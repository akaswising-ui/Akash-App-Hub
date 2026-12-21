import { createClient } from "@supabase/supabase-js";
import { requiredEnv } from "./http.js";

export const bucketName = process.env.SUPABASE_STORAGE_BUCKET || "creator-submissions";

export function supabaseAdmin() {
  return createClient(
    requiredEnv("SUPABASE_URL"),
    requiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
    {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { "X-Client-Info": "akash-app-hub-backend/1.0.0" } }
    }
  );
}