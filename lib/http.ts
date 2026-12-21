import type { VercelRequest, VercelResponse } from "@vercel/node";

export function setCors(req: VercelRequest, res: VercelResponse): void {
  const configured = process.env.ALLOWED_ORIGIN;
  const origin = req.headers.origin;
  if (configured) {
    res.setHeader("Access-Control-Allow-Origin", configured);
  } else if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS, GET");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
}

export function methodNotAllowed(res: VercelResponse, allowed: string): void {
  res.setHeader("Allow", allowed);
  res.status(405).json({ error: "Method not allowed" });
}

export function parseJson(req: VercelRequest): Record<string, unknown> | null {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) return null;
  return req.body as Record<string, unknown>;
}

export function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export function handleOptions(req: VercelRequest, res: VercelResponse): boolean {
  setCors(req, res);
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return true;
  }
  return false;
}