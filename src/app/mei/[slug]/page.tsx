import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  MapPin,
  Tag,
  Clock,
  MessageCircle,
  ExternalLink,
  Store,
  Building2,
} from "lucide-react";
import {
  getVerifiedBusinessBySlug,
  recordProfileView,
} from "@/modules/directory/queries";
import {
  extractClientIp,
  generateDailyVisitorHash,
} from "@/lib/analytics";
import { formatCnpj } from "@/lib/validators/cnpj";
import { formatWhatsappInput } from "@/modules/directory/schemas";
import { PublicHeader } from "@/components/public-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const business = await getVerifiedBusinessBySlug(slug);

  if (!business) {
    return { title: "Negócio não encontrado — Vitrine MEI SLM" };
  }

  return {
    title: `${business.tradeName} — Vitrine MEI São Lourenço da Mata`,
    description: `${business.categoryName} em ${business.neighborhoodName}. ${business.description.slice(0, 140)}`,
  };
}

export default async function MeiDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const business = await getVerifiedBusinessBySlug(slug);

  if (!business) {
    notFound();
  }

  // Registra visualização anônima do perfil (profile_view) com deduplicação de 12h
  const reqHeaders = await headers();
  const ip = extractClientIp(reqHeaders);
  const ua = reqHeaders.get("user-agent") ?? "unknown";
  const visitorHash = generateDailyVisitorHash(ip, ua);

  await recordProfileView({
    businessId: business.id,
    visitorHash,
  });

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />

      <main className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        <div>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/vitrine" />}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar para a vitrine
          </Button>
        </div>

        {/* Cartão principal do negócio */}
        <Card>
          <CardHeader className="gap-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                {business.logoUrl ? (
                  <Image
  src={business.logoUrl}
  alt={`Logo ${business.tradeName}`}
  width={80}
  height={80}
  className="h-20 w-20 shrink-0 rounded-xl border object-cover bg-muted"
/>
                ) : (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border bg-muted text-muted-foreground">
                    <Store className="h-8 w-8" />
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-2xl">
                      {business.tradeName}
                    </CardTitle>
                  </div>
                  <Badge
                    variant="secondary"
                    className="inline-flex items-center gap-1.5"
                  >
                    <BadgeCheck className="h-4 w-4 text-emerald-600" />
                    Selo Verificado — Sala do Empreendedor
                  </Badge>
                  <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
                    <span className="flex items-center gap-1">
                      <Tag className="h-3.5 w-3.5" />
                      {business.categoryName}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {business.neighborhoodName} ({business.neighborhoodZone})
                    </span>
                  </CardDescription>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:min-w-48">
                <Button
                  size="lg"
                  className="w-full"
                  nativeButton={false}
                  render={
                    <a
                      href={`/api/go/whatsapp/${business.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  }
                >
                  <MessageCircle className="mr-2 h-5 w-5" />
                  Chamar no WhatsApp
                </Button>

                {business.instagramUrl && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    nativeButton={false}
                    render={
                      <a
                        href={business.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      />
                    }
                  >
                    Ver no Instagram
                    <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6 border-t pt-6">
            {/* Sobre o negócio */}
            <div className="space-y-2">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Produtos e Serviços
              </h2>
              <p className="text-sm leading-relaxed whitespace-pre-line">
                {business.description}
              </p>
            </div>

            {/* Galeria de fotos */}
            {business.galleryUrls.length > 0 && (
              <div className="space-y-2">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Fotos do Negócio
                </h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  {business.galleryUrls.map((url, idx) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="aspect-square overflow-hidden rounded-lg border bg-muted hover:opacity-90 transition-opacity"
                    >
                      <a
  key={url}
  href={url}
  target="_blank"
  rel="noopener noreferrer"
  className="relative block aspect-square overflow-hidden rounded-lg border bg-muted hover:opacity-90 transition-opacity"
>
  <Image
    src={url}
    alt={`Foto ${idx + 1} de ${business.tradeName}`}
    fill
    sizes="(max-width: 640px) 100vw, 33vw"
    className="object-cover"
  />
</a>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Informações práticas e dados de formalização */}
            <div className="grid gap-4 rounded-lg border bg-muted/40 p-4 text-sm sm:grid-cols-2">
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 font-medium">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  Horário de funcionamento
                </p>
                <p className="text-muted-foreground">{business.openingHours}</p>
              </div>

              <div className="space-y-1">
                <p className="flex items-center gap-1.5 font-medium">
                  <MessageCircle className="h-4 w-4 text-muted-foreground" />
                  WhatsApp comercial
                </p>
                <p className="text-muted-foreground">
                  {formatWhatsappInput(business.whatsappNumber)}
                </p>
              </div>

              <div className="space-y-1 sm:col-span-2 border-t pt-3 text-xs text-muted-foreground">
                <p className="flex items-center gap-1.5 font-medium text-foreground">
                  <Building2 className="h-3.5 w-3.5" />
                  Empreendedor formalizado
                </p>
                <p>
                  Razão Social: {business.legalName} • CNPJ:{" "}
                  {formatCnpj(business.cnpj)}
                  {business.verifiedAt
                    ? ` • Verificado em ${new Date(
                        business.verifiedAt
                      ).toLocaleDateString("pt-BR")}`
                    : ""}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}