import { and, desc, eq, gte, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  analyticsEvents,
  businesses,
  categories,
  neighborhoods,
} from "@/db/schema";

export type PublicBusinessCard = {
  id: string;
  slug: string;
  tradeName: string;
  description: string;
  openingHours: string;
  logoUrl: string | null;
  verifiedAt: Date | null;
  categoryName: string;
  categorySlug: string;
  neighborhoodName: string;
  neighborhoodSlug: string;
};

export type PublicBusinessDetail = PublicBusinessCard & {
  legalName: string;
  cnpj: string;
  whatsappNumber: string;
  instagramUrl: string | null;
  galleryUrls: string[];
  neighborhoodZone: string;
};

export type SearchBusinessesParams = {
  q?: string;
  categorySlug?: string;
  neighborhoodSlug?: string;
};

/** Busca pública na Vitrine MEI com tolerância a acentos e erros de digitação */
export async function searchVerifiedBusinesses({
  q,
  categorySlug,
  neighborhoodSlug,
}: SearchBusinessesParams): Promise<PublicBusinessCard[]> {
  const cleanQuery = q?.trim() ?? "";
  const conditions: SQL[] = [eq(businesses.status, "verified")];

  if (categorySlug) {
    conditions.push(eq(categories.slug, categorySlug));
  }

  if (neighborhoodSlug) {
    conditions.push(eq(neighborhoods.slug, neighborhoodSlug));
  }

  let relevanceOrder: SQL | null = null;

  if (cleanQuery.length > 0) {
    const likePattern = `%${cleanQuery}%`;

    conditions.push(
      sql`(
        unaccent(lower(${businesses.tradeName})) ILIKE unaccent(lower(${likePattern}))
        OR unaccent(lower(${businesses.description})) ILIKE unaccent(lower(${likePattern}))
        OR unaccent(lower(${categories.name})) ILIKE unaccent(lower(${likePattern}))
        OR word_similarity(unaccent(lower(${cleanQuery})), unaccent(lower(${businesses.tradeName}))) > 0.35
        OR word_similarity(unaccent(lower(${cleanQuery})), unaccent(lower(${businesses.description}))) > 0.35
      )`
    );

    relevanceOrder = sql`GREATEST(
      word_similarity(unaccent(lower(${cleanQuery})), unaccent(lower(${businesses.tradeName}))),
      word_similarity(unaccent(lower(${cleanQuery})), unaccent(lower(${businesses.description})))
    ) DESC`;
  }

  const query = db
    .select({
      id: businesses.id,
      slug: businesses.slug,
      tradeName: businesses.tradeName,
      description: businesses.description,
      openingHours: businesses.openingHours,
      logoUrl: businesses.logoUrl,
      verifiedAt: businesses.verifiedAt,
      categoryName: categories.name,
      categorySlug: categories.slug,
      neighborhoodName: neighborhoods.name,
      neighborhoodSlug: neighborhoods.slug,
    })
    .from(businesses)
    .innerJoin(categories, eq(businesses.categoryId, categories.id))
    .innerJoin(neighborhoods, eq(businesses.neighborhoodId, neighborhoods.id))
    .where(and(...conditions));

  if (relevanceOrder) {
    return query.orderBy(relevanceOrder, desc(businesses.verifiedAt)).limit(40);
  }

  return query
    .orderBy(desc(businesses.verifiedAt), desc(businesses.createdAt))
    .limit(40);
}

/** Busca os últimos MEIs verificados para destaque na página inicial */
export async function getLatestVerifiedBusinesses(
  limit = 6
): Promise<PublicBusinessCard[]> {
  return db
    .select({
      id: businesses.id,
      slug: businesses.slug,
      tradeName: businesses.tradeName,
      description: businesses.description,
      openingHours: businesses.openingHours,
      logoUrl: businesses.logoUrl,
      verifiedAt: businesses.verifiedAt,
      categoryName: categories.name,
      categorySlug: categories.slug,
      neighborhoodName: neighborhoods.name,
      neighborhoodSlug: neighborhoods.slug,
    })
    .from(businesses)
    .innerJoin(categories, eq(businesses.categoryId, categories.id))
    .innerJoin(neighborhoods, eq(businesses.neighborhoodId, neighborhoods.id))
    .where(eq(businesses.status, "verified"))
    .orderBy(desc(businesses.verifiedAt), desc(businesses.createdAt))
    .limit(limit);
}

/** Busca os detalhes completos de um negócio verificado pelo slug */
export async function getVerifiedBusinessBySlug(
  slug: string
): Promise<PublicBusinessDetail | null> {
  const [item] = await db
    .select({
      id: businesses.id,
      slug: businesses.slug,
      tradeName: businesses.tradeName,
      legalName: businesses.legalName,
      cnpj: businesses.cnpj,
      description: businesses.description,
      openingHours: businesses.openingHours,
      whatsappNumber: businesses.whatsappNumber,
      instagramUrl: businesses.instagramUrl,
      logoUrl: businesses.logoUrl,
      galleryUrls: businesses.galleryUrls,
      verifiedAt: businesses.verifiedAt,
      categoryName: categories.name,
      categorySlug: categories.slug,
      neighborhoodName: neighborhoods.name,
      neighborhoodSlug: neighborhoods.slug,
      neighborhoodZone: neighborhoods.zone,
    })
    .from(businesses)
    .innerJoin(categories, eq(businesses.categoryId, categories.id))
    .innerJoin(neighborhoods, eq(businesses.neighborhoodId, neighborhoods.id))
    .where(and(eq(businesses.slug, slug), eq(businesses.status, "verified")))
    .limit(1);

  return item ?? null;
}

/** Registra busca realizada na vitrine (incluindo resultsCount = 0 para buscas sem oferta) */
export async function recordSearchQuery({
  query,
  neighborhood,
  resultsCount,
  visitorHash,
}: {
  query: string;
  neighborhood?: string;
  resultsCount: number;
  visitorHash: string;
}) {
  const clean = query.trim().slice(0, 120);
  if (clean.length < 3) return;

  try {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const recent = await db
      .select({ id: analyticsEvents.id })
      .from(analyticsEvents)
      .where(
        and(
          eq(analyticsEvents.eventType, "search_query"),
          eq(analyticsEvents.visitorHash, visitorHash),
          gte(analyticsEvents.createdAt, oneHourAgo),
          sql`${analyticsEvents.metadata}->>'query' = ${clean}`
        )
      )
      .limit(1);

    if (recent.length > 0) return;

    await db.insert(analyticsEvents).values({
      eventType: "search_query",
      businessId: null,
      visitorHash,
      metadata: {
        query: clean,
        neighborhood: neighborhood || undefined,
        resultsCount,
      },
    });
  } catch (err) {
    // Telemetria nunca pode derrubar a exibição da página
    console.error("Erro ao registrar busca na vitrine:", err);
  }
}

/** Registra visualização única do perfil do MEI (deduplicação de 12h por visitor_hash) */
export async function recordProfileView({
  businessId,
  visitorHash,
}: {
  businessId: string;
  visitorHash: string;
}) {
  try {
    const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);

    const recent = await db
      .select({ id: analyticsEvents.id })
      .from(analyticsEvents)
      .where(
        and(
          eq(analyticsEvents.eventType, "profile_view"),
          eq(analyticsEvents.businessId, businessId),
          eq(analyticsEvents.visitorHash, visitorHash),
          gte(analyticsEvents.createdAt, twelveHoursAgo)
        )
      )
      .limit(1);

    if (recent.length > 0) return;

    await db.insert(analyticsEvents).values({
      eventType: "profile_view",
      businessId,
      visitorHash,
      metadata: {},
    });
  } catch (err) {
    console.error("Erro ao registrar visualização do perfil:", err);
  }
}