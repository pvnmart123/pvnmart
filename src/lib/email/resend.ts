import { readFile } from "node:fs/promises";
import path from "node:path";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/format";
import type { OrderStatus } from "@/types/database";

const DEFAULT_FROM_EMAIL = "PVN Mart <orders@pvnmart.com>";
const LOGO_CID = "pvn-logo";
const PUBLIC_FALLBACK_LOGO_URL = "https://www.pvnmart.com/app-logo.jpeg";

let cachedLogoBase64: string | null | undefined;

async function getInlineLogoBase64(): Promise<string | null> {
  if (cachedLogoBase64 !== undefined) {
    return cachedLogoBase64;
  }
  try {
    const logoPath = path.join(process.cwd(), "public", "app-logo.jpeg");
    const buf = await readFile(logoPath);
    cachedLogoBase64 = buf.toString("base64");
  } catch {
    cachedLogoBase64 = null;
  }
  return cachedLogoBase64;
}

function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://www.pvnmart.com").replace(
    /\/+$/,
    ""
  );
}

function escapeHtml(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return false;
  }

  const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL;
  const logoBase64 = await getInlineLogoBase64();
  const resolvedHtml = params.html.replace(
    "__PVN_LOGO_SRC__",
    logoBase64 ? `cid:${LOGO_CID}` : PUBLIC_FALLBACK_LOGO_URL
  );

  const payload: Record<string, unknown> = {
    from,
    to: [params.to],
    subject: params.subject,
    html: resolvedHtml,
  };

  if (logoBase64) {
    payload.attachments = [
      {
        filename: "app-logo.jpeg",
        content: logoBase64,
        content_id: LOGO_CID,
      },
    ];
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("[Resend] Email delivery failed:", res.status, detail);
      return false;
    }

    return true;
  } catch (err) {
    console.error("[Resend] Network error sending email:", err);
    return false;
  }
}

interface OrderEmailContext {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  payment_method: "upi" | "cod";
  payment_status: string;
  order_status: string;
  subtotal_amount: number;
  discount_amount: number;
  coupon_code: string | null;
  shipping_amount: number;
  total_amount: number;
  shipping_address_line1: string;
  shipping_address_line2: string;
  shipping_city: string;
  shipping_state: string;
  shipping_postal_code: string;
  items: Array<{
    product_name_snapshot: string;
    quantity: number;
    line_total: number;
  }>;
  storeAddress: string;
}

async function fetchOrderEmailContext(
  orderId: string
): Promise<OrderEmailContext | null> {
  if (!process.env.RESEND_API_KEY?.trim()) {
    return null;
  }

  try {
    const admin = createAdminSupabaseClient();

    const [{ data: order }, { data: items }, { data: settings }] =
      await Promise.all([
        admin
          .from("orders")
          .select(
            "id, order_number, customer_name, customer_email, payment_method, payment_status, order_status, subtotal_amount, discount_amount, coupon_code, shipping_amount, total_amount, shipping_address_line1, shipping_address_line2, shipping_city, shipping_state, shipping_postal_code"
          )
          .eq("id", orderId)
          .maybeSingle(),
        admin
          .from("order_items")
          .select("product_name_snapshot, quantity, line_total")
          .eq("order_id", orderId),
        admin
          .from("store_settings")
          .select("store_address")
          .eq("id", 1)
          .maybeSingle(),
      ]);

    if (!order || !order.customer_email) {
      return null;
    }

    return {
      id: order.id,
      order_number: order.order_number,
      customer_name: order.customer_name,
      customer_email: order.customer_email,
      payment_method: order.payment_method as "upi" | "cod",
      payment_status: order.payment_status,
      order_status: order.order_status,
      subtotal_amount: Number(order.subtotal_amount),
      discount_amount: Number(order.discount_amount ?? 0),
      coupon_code: order.coupon_code ?? null,
      shipping_amount: Number(order.shipping_amount),
      total_amount: Number(order.total_amount),
      shipping_address_line1: order.shipping_address_line1,
      shipping_address_line2: order.shipping_address_line2 ?? "",
      shipping_city: order.shipping_city,
      shipping_state: order.shipping_state,
      shipping_postal_code: order.shipping_postal_code,
      items: (items ?? []).map((i) => ({
        product_name_snapshot: i.product_name_snapshot,
        quantity: Number(i.quantity),
        line_total: Number(i.line_total),
      })),
      storeAddress:
        settings?.store_address ||
        "Turakapeta, L.N. Peta Mandal, Srikakulam District, Andhra Pradesh 532458",
    };
  } catch (err) {
    console.error("[Resend] Failed to load order context:", err);
    return null;
  }
}

function renderOrderEmailHtml(options: {
  ctx: OrderEmailContext;
  eyebrow: string;
  headline: string;
  intro: string;
  statusBanner?: { tone: "green" | "amber" | "red"; text: string };
}): string {
  const { ctx, eyebrow, headline, intro, statusBanner } = options;
  const siteUrl = getSiteUrl();
  const trackUrl = `${siteUrl}/orders/${encodeURIComponent(ctx.id)}`;

  const bannerStyles =
    statusBanner?.tone === "red"
      ? "background-color:#FEF2F2; border:1px solid #FECACA; color:#991B1B;"
      : statusBanner?.tone === "amber"
        ? "background-color:#FFFBEB; border:1px solid #FDE68A; color:#92400E;"
        : "background-color:#E8F0E9; border:1px solid #C9DEC9; color:#123D2B;";

  const itemsRows = ctx.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0; border-bottom:1px solid #E8E4DA; font-size:13px; color:#202720;">
          ${escapeHtml(item.product_name_snapshot)}
          <span style="color:#777D75;"> &times; ${item.quantity}</span>
        </td>
        <td align="right" style="padding:10px 0; border-bottom:1px solid #E8E4DA; font-size:13px; font-weight:600; color:#202720; white-space:nowrap;">
          ${escapeHtml(formatINR(item.line_total))}
        </td>
      </tr>`
    )
    .join("");

  const discountRow =
    ctx.discount_amount > 0
      ? `
      <tr>
        <td style="padding:6px 0; font-size:13px; color:#123D2B;">
          Coupon Discount${ctx.coupon_code ? ` (${escapeHtml(ctx.coupon_code)})` : ""}
        </td>
        <td align="right" style="padding:6px 0; font-size:13px; font-weight:600; color:#123D2B;">
          -${escapeHtml(formatINR(ctx.discount_amount))}
        </td>
      </tr>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(headline)}</title>
</head>
<body style="margin:0; padding:0; background-color:#F8F6F0; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; color:#202720;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8F6F0; padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px; background-color:#FFFFFF; border:1px solid #E8E4DA; border-radius:10px; overflow:hidden;">
          <tr>
            <td style="background-color:#123D2B; padding:22px 28px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="vertical-align:middle; padding-right:12px;">
                    <img src="__PVN_LOGO_SRC__" alt="PVN Mart" width="42" height="42" style="display:block; width:42px; height:42px; border-radius:999px; border:2px solid #E8F0E9; background-color:#FFFFFF; object-fit:cover;" />
                  </td>
                  <td style="vertical-align:middle;">
                    <div style="font-family:Georgia, 'Times New Roman', serif; font-size:22px; line-height:1.1; color:#FFFFFF;">PVN Mart</div>
                    <div style="font-size:10px; font-weight:700; letter-spacing:1.5px; text-transform:uppercase; color:#DCE8DD; margin-top:4px;">Order ${escapeHtml(ctx.order_number)}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:28px;">
              <p style="margin:0 0 6px 0; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:1.6px; color:#123D2B;">
                ${escapeHtml(eyebrow)}
              </p>
              <h1 style="margin:0 0 12px 0; font-family:Georgia, 'Times New Roman', serif; font-size:26px; line-height:1.25; font-weight:400; color:#202720;">
                ${escapeHtml(headline)}
              </h1>
              <p style="margin:0 0 18px 0; font-size:14px; line-height:1.6; color:#515850;">
                Namaskaram ${escapeHtml(ctx.customer_name)},<br/>${escapeHtml(intro)}
              </p>

              ${
                statusBanner
                  ? `<div style="margin:0 0 20px 0; padding:12px 14px; border-radius:6px; font-size:13px; line-height:1.5; ${bannerStyles}">${escapeHtml(
                      statusBanner.text
                    )}</div>`
                  : ""
              }

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 18px 0;">
                ${itemsRows}
                <tr>
                  <td style="padding:10px 0 4px 0; font-size:13px; color:#515850;">Subtotal</td>
                  <td align="right" style="padding:10px 0 4px 0; font-size:13px; color:#202720;">${escapeHtml(formatINR(ctx.subtotal_amount))}</td>
                </tr>
                ${discountRow}
                <tr>
                  <td style="padding:4px 0 10px 0; font-size:13px; color:#515850;">Shipping</td>
                  <td align="right" style="padding:4px 0 10px 0; font-size:13px; color:#202720;">${escapeHtml(
                    formatINR(ctx.shipping_amount)
                  )}</td>
                </tr>
                <tr>
                  <td style="padding:12px 0 0 0; border-top:1px solid #E8E4DA; font-size:15px; font-weight:700; color:#202720;">Total</td>
                  <td align="right" style="padding:12px 0 0 0; border-top:1px solid #E8E4DA; font-size:16px; font-weight:700; color:#123D2B;">${escapeHtml(formatINR(ctx.total_amount))}</td>
                </tr>
              </table>

              <div style="background-color:#F8F6F0; border:1px solid #E8E4DA; border-radius:6px; padding:14px; margin:0 0 22px 0; font-size:12px; line-height:1.55; color:#515850;">
                <strong style="color:#202720; text-transform:uppercase; letter-spacing:1px; font-size:10px; display:block; margin-bottom:4px;">Delivery Address</strong>
                ${escapeHtml(ctx.shipping_address_line1)}${
    ctx.shipping_address_line2 ? `, ${escapeHtml(ctx.shipping_address_line2)}` : ""
  }<br/>
                ${escapeHtml(ctx.shipping_city)}, ${escapeHtml(ctx.shipping_state)} ${escapeHtml(ctx.shipping_postal_code)}<br/>
                <span style="color:#777D75;">Payment: ${
                  ctx.payment_method === "upi"
                    ? "Manual UPI Transfer"
                    : "Cash on Delivery"
                }</span>
              </div>

              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="background-color:#123D2B; border-radius:6px;">
                    <a href="${escapeHtml(trackUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block; padding:12px 22px; font-size:13px; font-weight:600; color:#FFFFFF; text-decoration:none;">
                      View Order Status
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="background-color:#09291D; padding:18px 28px; text-align:center;">
              <p style="margin:0 0 4px 0; font-size:12px; font-weight:600; color:#FFFFFF;">
                PVN Mart &mdash; Good groceries. Intiki nammakam tho.
              </p>
              <p style="margin:0; font-size:11px; color:#DCE8DD;">
                ${escapeHtml(ctx.storeAddress)}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendOrderPlacedEmail(orderId: string): Promise<void> {
  const ctx = await fetchOrderEmailContext(orderId);
  if (!ctx) return;

  const isUpi = ctx.payment_method === "upi";
  const subject = isUpi
    ? `Order ${ctx.order_number} received — Verifying your UPI payment`
    : `Order ${ctx.order_number} confirmed — PVN Mart`;

  const html = renderOrderEmailHtml({
    ctx,
    eyebrow: "Order Received",
    headline: isUpi
      ? "Thanks! Verifying your UPI payment"
      : "Your PVN Mart order is confirmed",
    intro: isUpi
      ? "Mee order & UPI payment screenshot maaku andayi. Team verify chesina ventane packing start chestamu."
      : "Mee Cash on Delivery order confirm ayyindi. Fresh groceries pack chesi tondaralo deliver chestamu.",
    statusBanner: isUpi
      ? {
          tone: "amber",
          text: "Status: Pending Payment Verification. You will receive another email once approved.",
        }
      : {
          tone: "green",
          text: `Status: Confirmed (${formatINR(ctx.total_amount)} payable on delivery).`,
        },
  });

  await sendResendEmail({
    to: ctx.customer_email,
    subject,
    html,
  });
}

export async function sendPaymentVerifiedEmail(orderId: string): Promise<void> {
  const ctx = await fetchOrderEmailContext(orderId);
  if (!ctx) return;

  const html = renderOrderEmailHtml({
    ctx,
    eyebrow: "Payment Verified",
    headline: "UPI payment verified & order confirmed!",
    intro:
      "Mee UPI payment verify ayyindi! Ippudu mee fresh groceries pack chesi tondaralo dispatch chestamu.",
    statusBanner: {
      tone: "green",
      text: `Payment Verified (${formatINR(ctx.total_amount)}). Order is now Confirmed.`,
    },
  });

  await sendResendEmail({
    to: ctx.customer_email,
    subject: `Payment Verified: Order ${ctx.order_number} Confirmed — PVN Mart`,
    html,
  });
}

export async function sendPaymentRejectedEmail(
  orderId: string,
  reason: string
): Promise<void> {
  const ctx = await fetchOrderEmailContext(orderId);
  if (!ctx) return;

  const html = renderOrderEmailHtml({
    ctx,
    eyebrow: "Payment Verification Issue",
    headline: "Your UPI payment could not be verified",
    intro:
      "Mee order payment screenshot check chesamu kani verify cheyalekapoyamu. Kindha details chudandi.",
    statusBanner: {
      tone: "red",
      text: `Reason: ${reason}. If money was debited, reach out via the Help button on pvnmart.com with Order ${ctx.order_number}.`,
    },
  });

  await sendResendEmail({
    to: ctx.customer_email,
    subject: `Action Needed: Payment update for Order ${ctx.order_number} — PVN Mart`,
    html,
  });
}

export async function sendOrderStatusEmail(
  orderId: string,
  newStatus: OrderStatus
): Promise<void> {
  if (newStatus !== "shipped" && newStatus !== "delivered") {
    return;
  }

  const ctx = await fetchOrderEmailContext(orderId);
  if (!ctx) return;

  const isDelivered = newStatus === "delivered";
  const html = renderOrderEmailHtml({
    ctx,
    eyebrow: isDelivered ? "Order Delivered" : "Out for Delivery",
    headline: isDelivered
      ? "Your PVN Mart groceries have been delivered!"
      : "Your PVN Mart order is on the way!",
    intro: isDelivered
      ? "Mee order intiki safely deliver ayyindi. PVN Mart tho shop chesinanduku dhanyavadalu!"
      : "Mee fresh groceries dispatch ayyayi! Tondaralo mee delivery address ki reach avtayi.",
    statusBanner: {
      tone: "green",
      text: isDelivered
        ? `Order ${ctx.order_number} marked as Delivered.`
        : `Order ${ctx.order_number} is now Shipped / Out for Delivery.`,
    },
  });

  await sendResendEmail({
    to: ctx.customer_email,
    subject: isDelivered
      ? `Delivered: Order ${ctx.order_number} — PVN Mart`
      : `Out for Delivery: Order ${ctx.order_number} — PVN Mart`,
    html,
  });
}

