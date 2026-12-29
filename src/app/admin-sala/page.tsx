import Link from "next/link";
import { sql } from "drizzle-orm";
import { ArrowRight, ClipboardCheck, CalendarDays, BarChart3 } from "lucide-react";
import { db } from "@/db";
import { businesses } from "@/db/schema";
import { requireRole } from "@/modules/auth/guards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const instant = false;

export default async function AdminSalaHomePage() {
  const session = await requireRole(["admin"]);

  const statusRows = await db
    .select({
      status: businesses.status,
      total: sql<number>`count(*)::int`,
    })
    .from(businesses)
    .groupBy(businesses.status);

  const counts: Record<string, number> = {};
  for (const row of statusRows) {
    counts[String(row.status)] = row.total;
  }

  const pendingCount = counts.pending ?? 0;
  const verifiedCount = counts.verified ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Painel da Sala do Empreendedor</h1>
        <p className="text-sm text-muted-foreground">
          Operador conectado: {session.user.name}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <ClipboardCheck className="h-4 w-4" />
                Fila de Curadoria
              </CardTitle>
              <Badge variant={pendingCount > 0 ? "default" : "secondary"}>
                {pendingCount} pendente{pendingCount === 1 ? "" : "s"}
              </Badge>
            </div>
            <CardDescription>
              {verifiedCount} MEI{verifiedCount === 1 ? "" : "s"} com Selo
              Verificado ativo. Valide CNPJs e gerencie aprovações.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button
              className="w-full"
              nativeButton={false}
              render={<Link href="/admin-sala/curadoria" />}
            >
              Abrir fila de curadoria
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="h-4 w-4" />
              Mural de Eventos (Fase 4)
            </CardTitle>
            <CardDescription>
              Publicação de cursos, feiras e gestão de inscritos.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button variant="outline" className="w-full" disabled>
              Disponível na Fase 4
            </Button>
          </CardFooter>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4" />
              Indicadores BI (Fase 4)
            </CardTitle>
            <CardDescription>
              MEIs por bairro, cliques no WhatsApp e buscas sem oferta.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button variant="outline" className="w-full" disabled>
              Disponível na Fase 4
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}