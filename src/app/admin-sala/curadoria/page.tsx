import Link from "next/link";
import { asc, desc, eq, sql } from "drizzle-orm";
import { ArrowLeft, History } from "lucide-react";
import { db } from "@/db";
import {
  auditLogs,
  businesses,
  categories,
  neighborhoods,
  users,
} from "@/db/schema";
import { requireRole } from "@/modules/auth/guards";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CurationCard } from "./curation-card";

export const instant = false;

const VALID_FILTERS = [
  "pending",
  "verified",
  "changes_requested",
  "suspended",
  "all",
] as const;
type FilterTab = (typeof VALID_FILTERS)[number];

const ACTION_LABELS: Record<string, string> = {
  BUSINESS_VERIFIED: "Aprovou Selo Verificado",
  BUSINESS_REJECTED: "Solicitou ajuste",
  BUSINESS_SUSPENDED: "Suspendeu cadastro",
};

export default async function AdminCuradoriaPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireRole(["admin"]);

  const resolvedParams = await searchParams;
  const activeTab: FilterTab = VALID_FILTERS.includes(
    resolvedParams.status as FilterTab
  )
    ? (resolvedParams.status as FilterTab)
    : "pending";

  const baseBusinessQuery = db
    .select({
      id: businesses.id,
      cnpj: businesses.cnpj,
      tradeName: businesses.tradeName,
      legalName: businesses.legalName,
      slug: businesses.slug,
      description: businesses.description,
      openingHours: businesses.openingHours,
      whatsappNumber: businesses.whatsappNumber,
      instagramUrl: businesses.instagramUrl,
      logoUrl: businesses.logoUrl,
      galleryUrls: businesses.galleryUrls,
      status: businesses.status,
      rejectionReason: businesses.rejectionReason,
      createdAt: businesses.createdAt,
      ownerName: users.name,
      ownerEmail: users.email,
      categoryName: categories.name,
      neighborhoodName: neighborhoods.name,
    })
    .from(businesses)
    .innerJoin(users, eq(businesses.ownerId, users.id))
    .innerJoin(categories, eq(businesses.categoryId, categories.id))
    .innerJoin(neighborhoods, eq(businesses.neighborhoodId, neighborhoods.id));

  const [countsRows, businessList, recentLogs] = await Promise.all([
    db
      .select({
        status: businesses.status,
        total: sql<number>`count(*)::int`,
      })
      .from(businesses)
      .groupBy(businesses.status),

    activeTab === "all"
      ? baseBusinessQuery.orderBy(desc(businesses.createdAt))
      : baseBusinessQuery
          .where(eq(businesses.status, activeTab))
          // Fila pendente em ordem FIFO (quem enviou primeiro é analisado primeiro)
          .orderBy(
            activeTab === "pending"
              ? asc(businesses.createdAt)
              : desc(businesses.createdAt)
          ),

    db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        details: auditLogs.details,
        createdAt: auditLogs.createdAt,
        actorName: users.name,
      })
      .from(auditLogs)
      .innerJoin(users, eq(auditLogs.actorId, users.id))
      .where(eq(auditLogs.targetType, "business"))
      .orderBy(desc(auditLogs.createdAt))
      .limit(5),
  ]);

  const countsByStatus: Record<string, number> = {};
  let totalAll = 0;
  for (const row of countsRows) {
    countsByStatus[String(row.status)] = row.total;
    totalAll += row.total;
  }

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: "pending", label: "Pendentes", count: countsByStatus.pending ?? 0 },
    { key: "verified", label: "Verificados", count: countsByStatus.verified ?? 0 },
    {
      key: "changes_requested",
      label: "Ajuste solicitado",
      count: countsByStatus.changes_requested ?? 0,
    },
    {
      key: "suspended",
      label: "Suspensos",
      count: countsByStatus.suspended ?? 0,
    },
    { key: "all", label: "Todos", count: totalAll },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Fila de Curadoria — MEIs</h1>
          <p className="text-sm text-muted-foreground">
            Valide CNPJs com apoio da BrasilAPI e libere o Selo Verificado para
            a vitrine pública.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/admin-sala" />}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar ao painel
        </Button>
      </div>

      {/* Abas de filtro por status */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Button
              key={tab.key}
              variant={isActive ? "default" : "outline"}
              size="sm"
              nativeButton={false}
              render={<Link href={`/admin-sala/curadoria?status=${tab.key}`} />}
            >
              {tab.label}
              <Badge
                variant={isActive ? "secondary" : "outline"}
                className="ml-2 px-1.5 py-0 text-[11px]"
              >
                {tab.count}
              </Badge>
            </Button>
          );
        })}
      </div>

      {/* Lista de negócios */}
      {businessList.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Nenhum negócio nesta fila
            </CardTitle>
            <CardDescription>
              Não há registros com o filtro selecionado no momento.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="space-y-4">
          {businessList.map((item) => (
            <CurationCard
              key={item.id}
              business={{
                ...item,
                status: String(item.status),
                createdAt: item.createdAt.toISOString(),
              }}
            />
          ))}
        </div>
      )}

      {/* Últimas ações registradas na trilha de auditoria */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="h-4 w-4" />
            Trilha de Auditoria Recente (audit_logs)
          </CardTitle>
          <CardDescription>
            Registro imutável das últimas 5 decisões tomadas pela Sala do
            Empreendedor.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentLogs.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Nenhuma ação de curadoria registrada ainda.
            </p>
          ) : (
            <ul className="divide-y text-xs">
              {recentLogs.map((log) => {
                const tradeName =
                  typeof log.details?.tradeName === "string"
                    ? log.details.tradeName
                    : "Negócio";
                const reason =
                  typeof log.details?.reason === "string"
                    ? log.details.reason
                    : null;

                return (
                  <li
                    key={log.id}
                    className="py-2.5 flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <span className="font-medium">{log.actorName}</span>{" "}
                      <span className="text-muted-foreground">
                        {ACTION_LABELS[log.action] ?? log.action}:
                      </span>{" "}
                      <span className="font-medium">{tradeName}</span>
                      {reason && (
                        <p className="text-muted-foreground mt-0.5">
                          Motivo: {reason}
                        </p>
                      )}
                    </div>
                    <span className="text-muted-foreground shrink-0">
                      {new Date(log.createdAt).toLocaleString("pt-BR")}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}