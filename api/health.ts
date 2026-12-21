import type { VercelRequest, VercelResponse } from "@vercel/node";
import { handleOptions, methodNotAllowed } from "../lib/http.js";

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (handleOptions(req, res)) return;
  if (req.method !== "GET") return methodNotAllowed(res, "GET, OPTIONS");
  return res.status(200).json({
    status: "ok",
    service: "Akash App Hub submission API",
    version: "1.0.0"
  });
}