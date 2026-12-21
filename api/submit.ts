import type { VercelRequest, VercelResponse } from "@vercel/node";
import { handleOptions, methodNotAllowed, parseJson, requiredEnv } from "../lib/http.js";
import { supabaseAdmin, bucketName } from "../lib/supabase.js";
import { submissionSchema } from "../lib/validation.js";

async function sendNotification(submission: z.infer<typeof submissionSchema>, id: string) {
  const apiKey = requiredEnv("RESEND_API_KEY");
  const to = requiredEnv("HUB_NOTIFICATION_EMAIL");
  const from = requiredEnv("EMAIL_FROM");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `New app submission: ${submission.appName}`,
      text: [
        "A new app has been submitted to Akash App Hub.",
        "",
        `Submission ID: ${id}`,
        `App: ${submission.appName}`,
        `Category: ${submission.category}`,
        `Creator: ${submission.creatorName}`,
        `Creator email: ${submission.creatorEmail}`,
        `Description: ${submission.description}`,
        `App file: ${submission.appFilePath}`,
        `Icon file: ${submission.iconFilePath || "Not provided"}`,
        `Website: ${submission.websiteUrl || "Not provided"}`,
        "",
        "Review this submission in the Hub admin workflow."
      ].join("\n")
    })
  });
  if (!response.ok) throw new Error(`Email provider returned ${response.status}: ${await response.text()}`);
}

import { z } from "zod";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (handleOptions(req, res)) return;
  if (req.method !== "POST") return methodNotAllowed(res, "POST, OPTIONS");

  const parsed = submissionSchema.safeParse(parseJson(req));
  if (!parsed.success) return res.status(400).json({ error: "Invalid submission", details: parsed.error.flatten() });
  const input = parsed.data;

  if (!input.appFilePath.startsWith(`${input.submissionId}/app/`)) {
    return res.status(400).json({ error: "App file does not match this submission" });
  }
  if (input.iconFilePath && !input.iconFilePath.startsWith(`${input.submissionId}/icon/`)) {
    return res.status(400).json({ error: "Icon file does not match this submission" });
  }

  try {
    const admin = supabaseAdmin();
    const { data: appObjects, error: appCheckError } = await admin.storage.from(bucketName)
      .list(`${input.submissionId}/app`);
    if (appCheckError || !appObjects?.length) {
      return res.status(400).json({ error: "App file upload is not complete" });
    }
    if (input.iconFilePath) {
      const { data: iconObjects, error: iconCheckError } = await admin.storage.from(bucketName)
        .list(`${input.submissionId}/icon`);
      if (iconCheckError || !iconObjects?.length) {
        return res.status(400).json({ error: "Icon upload is not complete" });
      }
    }

    const { data: saved, error: dbError } = await admin.from("app_submissions").insert({
      id: input.submissionId,
      app_name: input.appName,
      description: input.description,
      category: input.category,
      creator_name: input.creatorName,
      creator_email: input.creatorEmail,
      app_file_path: input.appFilePath,
      icon_file_path: input.iconFilePath || null,
      website_url: input.websiteUrl || null,
      status: "pending"
    }).select("id, status, created_at").single();

    if (dbError || !saved) {
      console.error("Submission database insert failed", dbError);
      return res.status(502).json({ error: "Could not save submission" });
    }

    let notificationSent = true;
    try {
      await sendNotification(input, saved.id);
    } catch (emailError) {
      notificationSent = false;
      console.error("Submission saved but notification failed", emailError);
    }

    return res.status(201).json({
      success: true,
      submission: saved,
      notificationSent,
      message: notificationSent
        ? "App submitted successfully. The Hub team has been notified."
        : "App submitted successfully, but email notification could not be sent. The submission is saved for review."
    });
  } catch (error) {
    console.error("submit failed", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}