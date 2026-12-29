import { Suspense } from "react";
import Link from "next/link";
import { Search, ArrowRight, BadgeCheck, Store, Briefcase } from "lucide-react";
import { getCachedCategories } from "@/modules/directory/cached-queries";
import { getLatestVerifiedBusinesses } from "@/modules/directory/queries";
import { PublicHeader } from "@/components/public-header";
import { BusinessCard } from "@/components/business-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function FeaturedBusinesses() {
  const latest = await getLatestVerifiedBusinesses(6);

  if (latest.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Primeiros MEIs chegando em breve
          </CardTitle>
          <CardDescription>
            Assim que a Sala do Empreendedor aprovar os cadastros, os negócios
            verificados aparecerão aqui.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {latest.map((business) => (
        <BusinessCard key={business.id} business={business} />
      ))}
    </div>
  );
}

export default async function HomePage() {
  const categories = await getCachedCategories();

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />

      <main className="mx-auto max-w-6xl px-4 py-10 space-y-12">
        {/* Hero com busca direta */}
        <section className="rounded-2xl border bg-card p-6 sm:p-10 space-y-6">
          <div className="max-w-2xl space-y-3">
            <Badge variant="secondary" className="inline-flex items-center gap-1.5">
              <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
              Plataforma Oficial • São Lourenço da Mata – PE
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Encontre serviços de MEIs verificados perto de você
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Valorize o comércio dos nossos bairros. Pesquise profissionais
              formalizados com CNPJ conferido pela Sala do Empreendedor e chame
              direto no WhatsApp.
            </p>
          </div>

          <form
            method="GET"
            action="/vitrine"
            className="flex flex-col gap-2 sm:flex-row max-w-2xl"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                name="q"
                placeholder="O que você procura? Ex.: eletricista, manicure, bolos..."
                className="h-10 pl-9"
              />
            </div>
            <Button type="submit" size="lg" className="sm:w-auto">
              Buscar na Vitrine
            </Button>
          </form>

          {/* Atalhos rápidos por categoria (cacheados com "use cache") */}
          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {categories.slice(0, 8).map((cat) => (
                <Button
                  key={cat.id}
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={<Link href={`/vitrine?categoria=${cat.slug}`} />}
                >
                  {cat.name}
                </Button>
              ))}
            </div>
          )}
        </section>

        {/* Últimos MEIs verificados */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold">MEIs Verificados</h2>
              <p className="text-sm text-muted-foreground">
                Empreendedores locais aprovados pela curadoria da Sala.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/vitrine" />}
            >
              Ver vitrine completa
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>

          <Suspense
            fallback={
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-56 rounded-xl border bg-muted/40 animate-pulse"
                  />
                ))}
              </div>
            }
          >
            <FeaturedBusinesses />
          </Suspense>
        </section>

        {/* Chamadas para Empreendedores e Candidatos */}
        <section className="grid gap-4 sm:grid-cols-2">
          <Card className="flex flex-col justify-between">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Store className="h-5 w-5 text-primary" />
                Você é MEI em São Lourenço da Mata?
              </CardTitle>
              <CardDescription>
                Cadastre seu negócio gratuitamente, ganhe o Selo Verificado da
                Sala do Empreendedor e receba contatos direto no seu WhatsApp.
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Button
                nativeButton={false}
                render={<Link href="/cadastro" />}
              >
                Cadastrar meu negócio
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>

          <Card className="flex flex-col justify-between">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Briefcase className="h-5 w-5 text-primary" />
                Procurando emprego na cidade?
              </CardTitle>
              <CardDescription>
                Crie sua conta de candidato para montar seu currículo
                padronizado em PDF e se candidatar às vagas locais (Fase 3).
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href="/cadastro" />}
              >
                Criar conta de candidato
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>
        </section>
      </main>
    </div>
  );
}