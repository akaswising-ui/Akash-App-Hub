# Akash App Hub backend

Creator submission API for Akash App Hub. GitHub stores the source; Vercel runs the API; Supabase stores private uploads and submission records; Resend sends Hub email notifications.

## Endpoints

- `GET /api/health` — health check.
- `POST /api/create-upload` — creates a short-lived private upload URL for an APK/AAB/ZIP or icon.
- `POST /api/submit` — verifies uploaded objects, saves a pending submission, and sends an email notification.

## Setup

1. Create a Supabase project and run `supabase/schema.sql` in its SQL Editor.
2. Create a Resend account, verify a sending domain, and create an API key.
3. Import this GitHub repository into Vercel.
4. Add the variables from `.env.example` to Vercel Project Settings → Environment Variables. Set `HUB_NOTIFICATION_EMAIL` to the actual Hub Gmail address. Set `EMAIL_FROM` to an address on the verified Resend domain.
5. Deploy and check `/api/health`.

Never commit provider secrets. In particular, the Supabase service-role key must remain server-side and must never be sent to the browser.

## Creator upload flow

1. Request the APK/AAB/ZIP upload URL by POSTing to `/api/create-upload` with `fileName`, `contentType`, `size`, and `kind: "app"`.
2. Upload the bytes directly to the returned Supabase signed URL using the returned token. Keep `submissionId` and `path`.
3. For an optional icon, call `/api/create-upload` again with the same `submissionId`, icon filename, MIME type, size, and `kind: "icon"`; upload it to the returned signed URL.
4. POST app details and both returned paths to `/api/submit`. The API returns success only after the database insert completes. If email delivery fails, the response clearly reports that separately.

## Limits and security

App packages are limited to 500 MB. Icons accept PNG, JPG/JPEG, WEBP and SVG. The Supabase bucket is private and RLS is enabled on the submissions table with no public policies. Upload URLs expire. The API checks file extension/MIME and verifies the uploaded objects exist.

Before broad public launch, add CAPTCHA/Turnstile, durable rate limiting, malware scanning/quarantine, admin authentication and review/download tooling. MIME and extension checks are not malware scanning.

## Important deployment note

GitHub is the code repository, not the live backend host. The API is not live until Vercel is connected and deployed, Supabase is configured, and Resend credentials are added. No notification can be sent until these steps are complete.