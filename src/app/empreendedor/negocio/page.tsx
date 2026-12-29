import Link from "next/link";
import { eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db";
import { businesses } from "@/db/schema";
import { requireRole } from "@/modules/auth/guards";
import {
  getCachedCategories,
  getCachedNeighborhoods,
} from "@/modules/directory/cached-queries";
import { Button } from "@/components/ui/button";
import { BusinessForm } from "./business-form";

export const instant = false;

export default async function EmpreendedorNegocioPage() {
  const session = await requireRole(["entrepreneur"]);

  const [[existingBusiness], categories, neighborhoods] = await Promise.all([
    db
      .select()
      .from(businesses)
      .where(eq(businesses.ownerId, session.user.id))
      .limit(1),
    getCachedCategories(),
    getCachedNeighborhoods(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Minha Vitrine MEI</h1>
          <p className="text-sm text-muted-foreground">
            Cadastre e mantenha atualizadas as informações públicas do seu
            negócio.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/empreendedor" />}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar ao painel
        </Button>
      </div>

      <BusinessForm
        initialBusiness={
          existingBusiness
            ? {
                id: existingBusiness.id,
                cnpj: existingBusiness.cnpj,
                tradeName: existingBusiness.tradeName,
                legalName: existingBusiness.legalName,
                slug: existingBusiness.slug,
                categoryId: existingBusiness.categoryId,
                neighborhoodId: existingBusiness.neighborhoodId,
                description: existingBusiness.description,
                openingHours: existingBusiness.openingHours,
                whatsappNumber: existingBusiness.whatsappNumber,
                instagramUrl: existingBusiness.instagramUrl,
                logoUrl: existingBusiness.logoUrl,
                galleryUrls: existingBusiness.galleryUrls,
                status: String(existingBusiness.status),
                rejectionReason: existingBusiness.rejectionReason,
              }
            : null
        }
        categories={categories}
        neighborhoods={neighborhoods}
      />
    </div>
  );
}