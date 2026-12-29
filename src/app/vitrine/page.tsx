import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { Search, RotateCcw, Store } from "lucide-react";
import {
  getCachedCategories,
  getCachedNeighborhoods,
} from "@/modules/directory/cached-queries";
import {
  recordSearchQuery,
  searchVerifiedBusinesses,
} from "@/modules/directory/queries";
import {
  extractClientIp,
  generateDailyVisitorHash,
} from "@/lib/analytics";
import { PublicHeader } from "@/components/public-header";
import { BusinessCard } from "@/components/business-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type VitrineSearchParams = {
  q?: string;
  bairro?: string;
  categoria?: string;
};

async function VitrineContent({
  searchParams,
}: {
  searchParams: Promise<VitrineSearchParams>;
}) {
  const [params, categories, neighborhoods] = await Promise.all([
    searchParams,
    getCachedCategories(),
    getCachedNeighborhoods(),
  ]);

  const q = params.q?.trim() ?? "";
  const bairro = params.bairro?.trim() ?? "";
  const categoria = params.categoria?.trim() ?? "";
  const hasFilters = Boolean(q || bairro || categoria);

  const results = await searchVerifiedBusinesses({
    q,
    neighborhoodSlug: bairro || undefined,
    categorySlug: categoria || undefined,
  });

  // Registra termo buscado e quantidade de resultados (inclui buscas sem oferta: resultsCount = 0)
  if (q.length >= 3) {
    const reqHeaders = await headers();
    const ip = extractClientIp(reqHeaders);
    const ua = reqHeaders.get("user-agent") ?? "unknown";
    const visitorHash = generateDailyVisitorHash(ip, ua);

    await recordSearchQuery({
      query: q,
      neighborhood: bairro || undefined,
      resultsCount: results.length,
      visitorHash,
    });
  }

  return (
    <div className="space-y-6">
      {/* Formulário GET puro — gera URLs compartilháveis e funciona mesmo sem JS */}
      <form
        method="GET"
        action="/vitrine"
        className="grid gap-3 rounded-xl border bg-card p-4 shadow-xs sm:grid-cols-12"
      >
        <div className="sm:col-span-5">
          <label htmlFor="q" className="sr-only">
            Buscar serviço ou negócio
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Ex.: manicure, eletricista, bolos..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="sm:col-span-3">
          <label htmlFor="categoria" className="sr-only">
            Categoria
          </label>
          <select
            id="categoria"
            name="categoria"
            defaultValue={categoria}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="">Todas as categorias</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="bairro" className="sr-only">
            Bairro
          </label>
          <select
            id="bairro"
            name="bairro"
            defaultValue={bairro}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="">Todos os bairros</option>
            {neighborhoods.map((nb) => (
              <option key={nb.id} value={nb.slug}>
                {nb.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" className="w-full">
            Buscar
          </Button>
          {hasFilters && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              title="Limpar filtros"
              nativeButton={false}
              render={<Link href="/vitrine" />}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          )}
        </div>
      </form>

      {/* Contador de resultados */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <p>
          {results.length === 0
            ? "Nenhum MEI verificado encontrado para esta busca."
            : `Mostrando ${results.length} MEI${results.length === 1 ? "" : "s"} verificado${results.length === 1 ? "" : "s"}`}
          {q ? (
            <>
              {" "}
              para <strong className="text-foreground">&ldquo;{q}&rdquo;</strong>
            </>
          ) : null}
        </p>
      </div>

      {/* Grade de resultados */}
      {results.length === 0 ? (
        <Card>
          <CardHeader className="items-center text-center py-10">
            <Store className="h-10 w-10 text-muted-foreground mb-2" />
            <CardTitle className="text-base">
              Nenhum negócio encontrado com esses filtros
            </CardTitle>
            <CardDescription className="max-w-md">
              Tente buscar por outro termo, remover o filtro de bairro ou ver
              todos os empreendedores verificados de São Lourenço da Mata.
            </CardDescription>
            {hasFilters && (
              <div className="pt-4">
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href="/vitrine" />}
                >
                  Ver toda a vitrine
                </Button>
              </div>
            )}
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((business) => (
            <BusinessCard key={business.id} business={business} />
          ))}
        </div>
      )}
    </div>
  );
}

function VitrineSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-16 rounded-xl border bg-muted/40 animate-pulse" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-60 rounded-xl border bg-muted/40 animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}

export default function VitrinePage({
  searchParams,
}: {
  searchParams: Promise<VitrineSearchParams>;
}) {
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />

      <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">
            Vitrine de MEIs Verificados
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Encontre produtos e serviços formalizados nos bairros de São
            Lourenço da Mata, validados pela Sala do Empreendedor.
          </p>
        </div>

        <Suspense fallback={<VitrineSkeleton />}>
          <VitrineContent searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}