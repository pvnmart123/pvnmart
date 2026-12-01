import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(request.url);
    const path = searchParams.get("path")?.trim();

    if (!path || path.includes("..")) {
      return NextResponse.json(
        { error: "Valid payment proof path is required." },
        { status: 400 }
      );
    }

    const adminClient = createAdminSupabaseClient();
    const { data, error } = await adminClient.storage
      .from("payment-proofs")
      .createSignedUrl(path, 60); // short-lived 60-second signed URL

    if (error || !data?.signedUrl) {
      return NextResponse.json(
        { error: "Unable to generate signed URL for payment proof." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      signedUrl: data.signedUrl,
      expiresInSeconds: 60,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to sign payment proof URL." },
      { status: 500 }
    );
  }
}

