import { NextResponse, type NextRequest } from "next/server";
import { and, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { analyticsEvents, businesses } from "@/db/schema";
import {
  extractClientIp,
  generateDailyVisitorHash,
} from "@/lib/analytics";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DEDUP_WINDOW_MS = 12 * 60 * 60 * 1000; // 12 horas

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  if (!UUID_REGEX.test(id)) {
    return NextResponse.redirect(new URL("/vitrine", request.url));
  }

  const [business] = await db
    .select({
      id: businesses.id,
      tradeName: businesses.tradeName,
      whatsappNumber: businesses.whatsappNumber,
    })
    .from(businesses)
    .where(and(eq(businesses.id, id), eq(businesses.status, "verified")))
    .limit(1);

  if (!business) {
    return NextResponse.redirect(new URL("/vitrine", request.url));
  }

  // Telemetria anônima compatível com LGPD (nunca persiste IP puro)
  try {
    const ip = extractClientIp(request.headers);
    const userAgent = request.headers.get("user-agent") ?? "unknown";
    const visitorHash = generateDailyVisitorHash(ip, userAgent);
    const windowStart = new Date(Date.now() - DEDUP_WINDOW_MS);

    const existingClick = await db
      .select({ id: analyticsEvents.id })
      .from(analyticsEvents)
      .where(
        and(
          eq(analyticsEvents.eventType, "whatsapp_click"),
          eq(analyticsEvents.businessId, business.id),
          eq(analyticsEvents.visitorHash, visitorHash),
          gte(analyticsEvents.createdAt, windowStart)
        )
      )
      .limit(1);

    if (existingClick.length === 0) {
      await db.insert(analyticsEvents).values({
        eventType: "whatsapp_click",
        businessId: business.id,
        visitorHash,
        metadata: {},
      });
    }
  } catch (err) {
    // Falha de telemetria nunca impede o morador de falar com o empreendedor
    console.error("Erro ao registrar clique no WhatsApp:", err);
  }

  const cleanPhone = business.whatsappNumber.replace(/\D/g, "");
  const message = `Olá! Encontrei ${business.tradeName} na Vitrine MEI de São Lourenço da Mata e gostaria de mais informações.`;
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

  return NextResponse.redirect(whatsappUrl, { status: 302 });
}