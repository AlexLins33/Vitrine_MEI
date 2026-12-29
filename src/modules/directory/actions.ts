"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { businesses } from "@/db/schema";
import { requireRole } from "@/modules/auth/guards";
import { extractFieldErrors } from "@/modules/auth/schemas";
import { businessFormSchema } from "@/modules/directory/schemas";
import { lookupCnpj, type CnpjLookupResult } from "@/lib/brasilapi";
import { buildUniqueSlug } from "@/lib/slug";
import {
  uploadPublicImageFile,
  deletePublicImageByUrl,
} from "@/lib/storage";

const MAX_GALLERY_PHOTOS = 3;

export type SaveBusinessActionResult =
  | { ok: true; message: string; status: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Consulta dados públicos do CNPJ na BrasilAPI para autopreenchimento */
export async function lookupCnpjAction(
  rawCnpj: string
): Promise<CnpjLookupResult> {
  await requireRole(["entrepreneur", "admin"]);
  return lookupCnpj(rawCnpj);
}

/** Cria ou atualiza o cadastro da Vitrine MEI do empreendedor logado */
export async function saveBusinessAction(
  formData: FormData
): Promise<SaveBusinessActionResult> {
  const session = await requireRole(["entrepreneur"]);

  // 1. Validação dos campos de texto com Zod no servidor
  const parsed = businessFormSchema.safeParse({
    cnpj: String(formData.get("cnpj") ?? ""),
    tradeName: String(formData.get("tradeName") ?? ""),
    legalName: String(formData.get("legalName") ?? ""),
    categoryId: String(formData.get("categoryId") ?? ""),
    neighborhoodId: String(formData.get("neighborhoodId") ?? ""),
    description: String(formData.get("description") ?? ""),
    openingHours: String(formData.get("openingHours") ?? ""),
    whatsappNumber: String(formData.get("whatsappNumber") ?? ""),
    instagramUrl: String(formData.get("instagramUrl") ?? ""),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise os campos destacados antes de salvar.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const data = parsed.data;

  // 2. Busca o negócio atual do empreendedor (MVP: 1 negócio por conta)
  const [existing] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.ownerId, session.user.id))
    .limit(1);

  if (existing && String(existing.status) === "suspended") {
    return {
      ok: false,
      error:
        "Este cadastro está suspenso pela Sala do Empreendedor e não pode ser editado. Procure a Sala para regularização.",
    };
  }

  // 3. Verifica se o CNPJ já está cadastrado por outro empreendedor
  const cnpjConflict = await db
    .select({ id: businesses.id })
    .from(businesses)
    .where(
      existing
        ? and(eq(businesses.cnpj, data.cnpj), ne(businesses.id, existing.id))
        : eq(businesses.cnpj, data.cnpj)
    )
    .limit(1);

  if (cnpjConflict.length > 0) {
    return {
      ok: false,
      error: "Este CNPJ já está cadastrado em outra vitrine na plataforma.",
      fieldErrors: { cnpj: "CNPJ já registrado na plataforma." },
    };
  }

  // 4. Prepara arquivos de mídia (Logo + Galeria de até 3 fotos)
  const rawLogo = formData.get("logo");
  const logoFile =
    rawLogo instanceof File && rawLogo.size > 0 ? rawLogo : null;
  const removeLogo = formData.get("removeLogo") === "true";

  // Mantém apenas URLs de galeria que realmente pertenciam a este negócio
  const existingGallery = existing?.galleryUrls ?? [];
  let keptGalleryUrls: string[] = [];
  const rawKeptGallery = formData.get("keptGalleryUrls");
  if (typeof rawKeptGallery === "string" && rawKeptGallery) {
    try {
      const parsedUrls = JSON.parse(rawKeptGallery);
      if (Array.isArray(parsedUrls)) {
        keptGalleryUrls = parsedUrls.filter(
          (url): url is string =>
            typeof url === "string" && existingGallery.includes(url)
        );
      }
    } catch {
      keptGalleryUrls = existingGallery;
    }
  } else if (existing) {
    keptGalleryUrls = existingGallery;
  }

  const newGalleryFiles = formData
    .getAll("gallery")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (keptGalleryUrls.length + newGalleryFiles.length > MAX_GALLERY_PHOTOS) {
    return {
      ok: false,
      error: `Você pode manter no máximo ${MAX_GALLERY_PHOTOS} fotos na galeria.`,
    };
  }

  // Controle de rollback para não deixar lixo no R2 se algo falhar
  const newlyUploadedUrls: string[] = [];
  const urlsToDeleteAfterSave: string[] = [];

  try {
    // 5. Upload do logo (se enviado)
    let finalLogoUrl: string | null = existing?.logoUrl ?? null;

    if (logoFile) {
      const uploadedLogo = await uploadPublicImageFile(logoFile, "businesses");
      newlyUploadedUrls.push(uploadedLogo.url);
      if (existing?.logoUrl) {
        urlsToDeleteAfterSave.push(existing.logoUrl);
      }
      finalLogoUrl = uploadedLogo.url;
    } else if (removeLogo && existing?.logoUrl) {
      urlsToDeleteAfterSave.push(existing.logoUrl);
      finalLogoUrl = null;
    }

    // 6. Upload das novas fotos da galeria
    const uploadedGalleryUrls: string[] = [];
    for (const file of newGalleryFiles) {
      const uploaded = await uploadPublicImageFile(file, "businesses");
      newlyUploadedUrls.push(uploaded.url);
      uploadedGalleryUrls.push(uploaded.url);
    }

    const finalGalleryUrls = [...keptGalleryUrls, ...uploadedGalleryUrls];

    // Marca fotos antigas removidas pelo usuário para exclusão após salvar no banco
    for (const oldUrl of existingGallery) {
      if (!keptGalleryUrls.includes(oldUrl)) {
        urlsToDeleteAfterSave.push(oldUrl);
      }
    }

    // 7. Gravação no PostgreSQL (Insert ou Update)
    if (!existing) {
      // Gera slug único
      let slug = buildUniqueSlug(data.tradeName);
      const slugTaken = await db
        .select({ id: businesses.id })
        .from(businesses)
        .where(eq(businesses.slug, slug))
        .limit(1);

      if (slugTaken.length > 0) {
        slug = buildUniqueSlug(data.tradeName, true);
      }

      await db.insert(businesses).values({
        ownerId: session.user.id,
        cnpj: data.cnpj,
        tradeName: data.tradeName,
        legalName: data.legalName,
        slug,
        categoryId: data.categoryId,
        neighborhoodId: data.neighborhoodId,
        description: data.description,
        openingHours: data.openingHours,
        whatsappNumber: data.whatsappNumber,
        instagramUrl: data.instagramUrl,
        logoUrl: finalLogoUrl,
        galleryUrls: finalGalleryUrls,
        status: "pending",
      });

      revalidatePath("/empreendedor");
      revalidatePath("/empreendedor/negocio");

      return {
        ok: true,
        status: "pending",
        message:
          "Cadastro enviado com sucesso! Sua vitrine agora está na fila de curadoria da Sala do Empreendedor.",
      };
    } else {
      const currentStatus = String(existing.status);
      const changedIdentityData =
        existing.cnpj !== data.cnpj ||
        existing.tradeName !== data.tradeName ||
        existing.legalName !== data.legalName;

      // Só volta para curadoria se não estava verificado ou se alterou dados fiscais/nome
      const needsReverification =
        currentStatus !== "verified" || changedIdentityData;

      await db
        .update(businesses)
        .set({
          cnpj: data.cnpj,
          tradeName: data.tradeName,
          legalName: data.legalName,
          categoryId: data.categoryId,
          neighborhoodId: data.neighborhoodId,
          description: data.description,
          openingHours: data.openingHours,
          whatsappNumber: data.whatsappNumber,
          instagramUrl: data.instagramUrl,
          logoUrl: finalLogoUrl,
          galleryUrls: finalGalleryUrls,
          ...(needsReverification
            ? {
                status: "pending" as const,
                rejectionReason: null,
                verifiedAt: null,
              }
            : {}),
        })
        .where(
          and(
            eq(businesses.id, existing.id),
            eq(businesses.ownerId, session.user.id)
          )
        );

      // Limpa arquivos antigos substituídos no R2 (sem quebrar o fluxo se falhar)
      await Promise.allSettled(
        urlsToDeleteAfterSave.map((url) => deletePublicImageByUrl(url))
      );

      revalidatePath("/empreendedor");
      revalidatePath("/empreendedor/negocio");

      return {
        ok: true,
        status: needsReverification ? "pending" : currentStatus,
        message: needsReverification
          ? "Dados atualizados e enviados novamente para análise da Sala do Empreendedor."
          : "Vitrine atualizada com sucesso! Seu Selo Verificado permanece ativo.",
      };
    }
  } catch (err) {
    // Rollback: apaga do R2 qualquer arquivo recém-enviado nesta tentativa
    await Promise.allSettled(
      newlyUploadedUrls.map((url) => deletePublicImageByUrl(url))
    );

    const message =
      err instanceof Error
        ? err.message
        : "Não foi possível salvar seu negócio. Tente novamente.";

    return { ok: false, error: message };
  }
}