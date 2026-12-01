import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getStoreSettings } from "@/lib/data/store";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const EXTENSION_MAP: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Please sign in to upload your payment screenshot." },
      { status: 401 }
    );
  }

  const settings = await getStoreSettings();

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Payment screenshot file is required." },
        { status: 400 }
      );
    }

    const allowedFormats = settings.allowed_proof_formats ?? [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];
    if (!allowedFormats.includes(file.type)) {
      return NextResponse.json(
        {
          error: `Unsupported image format (${file.type || "unknown"}). Allowed: ${allowedFormats.join(", ")}`,
        },
        { status: 400 }
      );
    }

    const maxBytes = (settings.max_proof_size_mb || 5) * 1024 * 1024;
    if (file.size <= 0 || file.size > maxBytes) {
      return NextResponse.json(
        {
          error: `File size must be under ${settings.max_proof_size_mb || 5} MB.`,
        },
        { status: 400 }
      );
    }

    const ext = EXTENSION_MAP[file.type] ?? "jpg";
    const storagePath = `${user.id}/${randomUUID()}.${ext}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from("payment-proofs")
      .upload(storagePath, arrayBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: "Failed to upload screenshot to secure storage." },
        { status: 500 }
      );
    }

    return NextResponse.json({ path: storagePath });
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart upload request." },
      { status: 400 }
    );
  }
}

