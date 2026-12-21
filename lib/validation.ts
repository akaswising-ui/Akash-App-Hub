import { z } from "zod";

export const categories = [
  "Education", "Games", "Productivity", "Development", "AI & Tools",
  "Entertainment", "Utilities", "Design", "Other"
] as const;

export const uploadRequestSchema = z.object({
  submissionId: z.string().uuid().optional(),
  fileName: z.string().trim().min(1).max(180),
  contentType: z.string().trim().min(3).max(120),
  size: z.number().int().positive().max(500 * 1024 * 1024),
  kind: z.enum(["app", "icon"])
});

export const submissionSchema = z.object({
  submissionId: z.string().uuid(),
  appName: z.string().trim().min(2).max(80),
  description: z.string().trim().min(20).max(3000),
  category: z.enum(categories),
  creatorName: z.string().trim().min(2).max(80),
  creatorEmail: z.string().trim().email().max(254),
  appFilePath: z.string().trim().min(10).max(500),
  iconFilePath: z.string().trim().min(10).max(500).optional().nullable(),
  websiteUrl: z.string().trim().url().max(500).optional().or(z.literal("")).nullable()
});

const appTypes = new Set([
  "application/vnd.android.package-archive", "application/octet-stream",
  "application/zip", "application/x-zip-compressed", "application/vnd.android.aab"
]);
const iconTypes = new Set(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]);

export function validateFileType(kind: "app" | "icon", contentType: string, fileName: string): boolean {
  const lower = fileName.toLowerCase();
  if (kind === "app") return appTypes.has(contentType) && /\.(apk|aab|zip)$/i.test(lower);
  return iconTypes.has(contentType) && /\.(png|jpe?g|webp|svg)$/i.test(lower);
}