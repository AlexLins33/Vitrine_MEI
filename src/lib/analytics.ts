import crypto from "node:crypto";

/**
 * Gera um identificador anônimo diário para deduplicação de eventos (LGPD).
 * Nunca persiste o endereço IP puro no banco de dados.
 */
export function generateDailyVisitorHash(
  ip: string,
  userAgent: string
): string {
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const secret = process.env.BETTER_AUTH_SECRET || "vitrine-mei-slm-salt";

  return crypto
    .createHash("sha256")
    .update(`${ip}|${userAgent}|${today}|${secret}`)
    .digest("hex");
}

/** Extrai o IP do visitante respeitando proxies (Cloudflare / Vercel / Nginx) */
export function extractClientIp(headersList: Headers): string {
  const cfIp = headersList.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();

  const forwarded = headersList.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";

  return headersList.get("x-real-ip")?.trim() || "unknown";
}