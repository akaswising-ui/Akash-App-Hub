import type { VercelRequest, VercelResponse } from "@vercel/node";
import { randomUUID } from "node:crypto";
import { handleOptions, methodNotAllowed, parseJson } from "../lib/http.js";
import { supabaseAdmin, bucketName } from "../lib/supabase.js";
import { uploadRequestSchema, validateFileType } from "../lib/validation.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (handleOptions(req, res)) return;
  if (req.method !== "POST") return methodNotAllowed(res, "POST, OPTIONS");

  const parsed = uploadRequestSchema.safeParse(parseJson(req));
  if (!parsed.success) return res.status(400).json({ error: "Invalid upload details", details: parsed.error.flatten() });

  const input = parsed.data;
  if (!validateFileType(input.kind, input.contentType, input.fileName)) {
    return res.status(415).json({ error: "Unsupported file type for this upload" });
  }

  try {
    const submissionId = randomUUID();
    const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120);
    const path = `${submissionId}/${input.kind}/${randomUUID()}-${safeName}`;
    const admin = supabaseAdmin();
    const { data, error } = await admin.storage.from(bucketName).createSignedUploadUrl(path, { upsert: false });
    if (error || !data) {
      console.error("Signed upload URL creation failed", error);
      return res.status(502).json({ error: "Could not prepare secure file upload" });
    }

    return res.status(200).json({
      submissionId,
      path,
      token: data.token,
      signedUrl: data.signedUrl,
      bucket: bucketName,
      expiresInSeconds: 7200
    });
  } catch (error) {
    console.error("create-upload failed", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}