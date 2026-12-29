import Link from "next/link";
import { eq } from "drizzle-orm";
import { Store, Briefcase, ArrowRight } from "lucide-react";
import { db } from "@/db";
import { businesses } from "@/db/schema";
import { requireRole } from "@/modules/auth/guards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const instant = false;

function getBadgeForStatus(status: string) {
  switch (status) {
    case "verified":
      return { label: "Verificado", variant: "default" as const };
    case "pending":
      return { label: "Em análise", variant: "secondary" as const };
    case "suspended":
      return { label: "Suspenso", variant: "destructive" as const };
    default:
      return { label: "Ajuste solicitado", variant: "destructive" as const };
  }
}

export default async function EmpreendedorHomePage() {
  const session = await requireRole(["entrepreneur"]);

  const [myBusiness] = await db
    .select({
      id: businesses.id,
      tradeName: businesses.tradeName,
      status: businesses.status,
      rejectionReason: businesses.rejectionReason,
    })
    .from(businesses)
    .where(eq(businesses.ownerId, session.user.id))
    .limit(1);

  const statusBadge = myBusiness
    ? getBadgeForStatus(String(myBusiness.status))
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Painel do Empreendedor</h1>
        <p className="text-sm text-muted-foreground">
          Bem-vindo, {session.user.name}. Gerencie sua vitrine verificada e suas
          vagas locais.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Store className="h-4 w-4" />
                Minha Vitrine MEI
              </CardTitle>
              {statusBadge ? (
                <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
              ) : (
                <Badge variant="outline">Não cadastrado</Badge>
              )}
            </div>
            <CardDescription>
              {myBusiness
                ? `Negócio cadastrado: ${myBusiness.tradeName}.`
                : "Cadastre seu CNPJ, fotos e WhatsApp para receber o Selo Verificado."}
            </CardDescription>
          </CardHeader>

          {myBusiness?.rejectionReason && (
            <CardContent className="pt-0">
              <p className="rounded-md bg-destructive/10 p-2.5 text-xs text-destructive">
                <strong>Motivo do ajuste:</strong> {myBusiness.rejectionReason}
              </p>
            </CardContent>
          )}

          <CardFooter>
            <Button
              className="w-full"
              nativeButton={false}
              render={<Link href="/empreendedor/negocio" />}
            >
              {myBusiness ? "Gerenciar minha vitrine" : "Cadastrar meu negócio"}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Briefcase className="h-4 w-4" />
              Minhas Vagas (Fase 3)
            </CardTitle>
            <CardDescription>
              Publicação de vagas e visualização de currículos recebidos em São
              Lourenço da Mata.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button variant="outline" className="w-full" disabled>
              Disponível na Fase 3
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}