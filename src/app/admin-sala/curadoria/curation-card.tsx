"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  Ban,
  Search,
  Loader2,
  AlertCircle,
  MapPin,
  Tag,
  Phone,
  Clock,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import { lookupCnpjAction } from "@/modules/directory/actions";
import { moderateBusinessAction } from "@/modules/admin/actions";
import type { CnpjLookupData } from "@/lib/brasilapi";
import { formatCnpj } from "@/lib/validators/cnpj";
import { formatWhatsappInput } from "@/modules/directory/schemas";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type CurationBusinessItem = {
  id: string;
  cnpj: string;
  tradeName: string;
  legalName: string;
  slug: string;
  description: string;
  openingHours: string;
  whatsappNumber: string;
  instagramUrl: string | null;
  logoUrl: string | null;
  galleryUrls: string[];
  status: string;
  rejectionReason: string | null;
  createdAt: string;
  ownerName: string;
  ownerEmail: string;
  categoryName: string;
  neighborhoodName: string;
};

function getStatusBadge(status: string) {
  switch (status) {
    case "verified":
      return { label: "Verificado", variant: "default" as const };
    case "pending":
      return { label: "Pendente", variant: "secondary" as const };
    case "suspended":
      return { label: "Suspenso", variant: "destructive" as const };
    default:
      return { label: "Ajuste solicitado", variant: "destructive" as const };
  }
}

export function CurationCard({ business }: { business: CurationBusinessItem }) {
  const router = useRouter();

  // Estado da consulta BrasilAPI
  const [rfLoading, setRfLoading] = useState(false);
  const [rfData, setRfData] = useState<CnpjLookupData | null>(null);
  const [rfError, setRfError] = useState<string | null>(null);

  // Estado das ações de curadoria
  const [openReasonMode, setOpenReasonMode] = useState<
    null | "reject" | "suspend"
  >(null);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const badge = getStatusBadge(business.status);

  async function handleCheckReceita() {
    setRfLoading(true);
    setRfError(null);

    try {
      const res = await lookupCnpjAction(business.cnpj);
      if (!res.ok) {
        setRfError(res.error);
        return;
      }
      setRfData(res.data);
    } catch {
      setRfError("Falha de conexão com a BrasilAPI.");
    } finally {
      setRfLoading(false);
    }
  }

  async function handleModerate(decision: "approve" | "reject" | "suspend") {
    setActionError(null);
    setActionSuccess(null);
    setIsSubmitting(true);

    try {
      const res = await moderateBusinessAction({
        businessId: business.id,
        decision,
        reason: decision === "approve" ? "" : reason,
      });

      if (!res.ok) {
        setActionError(res.error);
        return;
      }

      setActionSuccess(res.message);
      setOpenReasonMode(null);
      setReason("");
      router.refresh();
    } catch {
      setActionError("Erro inesperado ao salvar decisão.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {business.logoUrl ? (
              <a
                href={business.logoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border bg-muted"
                title="Abrir logo em nova aba"
              >
                <img
                  src={business.logoUrl}
                  alt={`Logo ${business.tradeName}`}
                  className="h-full w-full object-cover"
                />
              </a>
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-dashed text-[10px] text-muted-foreground">
                Sem logo
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-lg">{business.tradeName}</CardTitle>
                <Badge variant={badge.variant}>{badge.label}</Badge>
              </div>
              <CardDescription className="mt-0.5">
                {business.legalName} •{" "}
                <strong className="text-foreground">
                  {formatCnpj(business.cnpj)}
                </strong>
              </CardDescription>
              <p className="text-xs text-muted-foreground mt-1">
                Responsável: {business.ownerName} ({business.ownerEmail}) •
                Enviado em{" "}
                {new Date(business.createdAt).toLocaleDateString("pt-BR")}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCheckReceita}
            disabled={rfLoading || isSubmitting}
          >
            {rfLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Search className="mr-2 h-4 w-4" />
            )}
            Consultar Receita (BrasilAPI)
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Retorno da conferência oficial na BrasilAPI */}
        {rfError && (
          <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{rfError}</span>
          </div>
        )}

        {rfData && (
          <div className="rounded-lg border bg-muted/50 p-3.5 text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-semibold text-sm">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Dados Oficiais — Receita Federal (BrasilAPI)
              </span>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant={rfData.isActive ? "default" : "destructive"}>
                  Situação: {rfData.registrationStatus}
                </Badge>
                {rfData.isMei !== null && (
                  <Badge variant={rfData.isMei ? "secondary" : "outline"}>
                    {rfData.isMei ? "Optante MEI" : "Não optante MEI"}
                  </Badge>
                )}
              </div>
            </div>

            <div className="grid gap-1.5 sm:grid-cols-2 text-muted-foreground">
              <p>
                <strong className="text-foreground">Razão Social:</strong>{" "}
                {rfData.legalName || "N/I"}
              </p>
              <p>
                <strong className="text-foreground">Município/UF:</strong>{" "}
                {rfData.city}/{rfData.state}
                {rfData.neighborhood ? ` — ${rfData.neighborhood}` : ""}
              </p>
              <p className="sm:col-span-2">
                <strong className="text-foreground">CNAE Principal:</strong>{" "}
                {rfData.cnaeCode} — {rfData.cnaeDescription || "N/I"}
              </p>
            </div>
          </div>
        )}

        {/* Metadados do cadastro */}
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5" />
            {business.categoryName}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" />
            {business.neighborhoodName}
          </span>
          <span className="flex items-center gap-1.5">
            <Phone className="h-3.5 w-3.5" />
            {formatWhatsappInput(business.whatsappNumber)}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            {business.openingHours}
          </span>
          {business.instagramUrl && (
            <a
              href={business.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-primary hover:underline"
            >
              Instagram
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        {/* Descrição */}
        <p className="text-sm whitespace-pre-line rounded-md border bg-background p-3">
          {business.description}
        </p>

        {/* Galeria de fotos */}
        {business.galleryUrls.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">
              Fotos enviadas ({business.galleryUrls.length}) — clique para
              ampliar:
            </p>
            <div className="grid grid-cols-3 gap-2 max-w-sm">
              {business.galleryUrls.map((url, idx) => (
                <a
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="aspect-square overflow-hidden rounded-md border bg-muted hover:opacity-90"
                >
                  <img
                    src={url}
                    alt={`Foto ${idx + 1} de ${business.tradeName}`}
                    className="h-full w-full object-cover"
                  />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Motivo anterior, se existir */}
        {business.rejectionReason && (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
            <strong>Última observação registrada:</strong>{" "}
            {business.rejectionReason}
          </div>
        )}

        {/* Feedback da ação */}
        {actionError && (
          <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{actionError}</span>
          </div>
        )}

        {actionSuccess && (
          <div className="flex items-start gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* Caixa de motivo (quando clicar em Pedir Ajuste ou Suspender) */}
        {openReasonMode && (
          <div className="space-y-2 rounded-lg border bg-muted/40 p-3.5">
            <Label htmlFor={`reason-${business.id}`}>
              {openReasonMode === "reject"
                ? "Motivo do pedido de ajuste (será enviado por e-mail ao empreendedor) *"
                : "Motivo da suspensão (registrado em auditoria e enviado ao empreendedor) *"}
            </Label>
            <Textarea
              id={`reason-${business.id}`}
              rows={3}
              placeholder={
                openReasonMode === "reject"
                  ? "Ex.: A foto enviada está ilegível e o bairro informado diverge do endereço de atendimento."
                  : "Ex.: CNPJ baixado na Receita Federal conforme conferência oficial."
              }
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={isSubmitting}
            />
            <div className="flex flex-wrap gap-2 justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setOpenReasonMode(null);
                  setReason("");
                  setActionError(null);
                }}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => handleModerate(openReasonMode)}
                disabled={isSubmitting}
              >
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {openReasonMode === "reject"
                  ? "Confirmar pedido de ajuste"
                  : "Confirmar suspensão"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex flex-wrap gap-2 border-t pt-4">
        {business.status !== "verified" && (
          <Button
            type="button"
            size="sm"
            onClick={() => handleModerate("approve")}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="mr-2 h-4 w-4" />
            )}
            Aprovar (Selo Verificado)
          </Button>
        )}

        {business.status !== "rejected" && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setActionError(null);
              setOpenReasonMode(openReasonMode === "reject" ? null : "reject");
            }}
            disabled={isSubmitting}
          >
            <XCircle className="mr-2 h-4 w-4" />
            Pedir ajuste
          </Button>
        )}

        {business.status !== "suspended" && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => {
              setActionError(null);
              setOpenReasonMode(
                openReasonMode === "suspend" ? null : "suspend"
              );
            }}
            disabled={isSubmitting}
          >
            <Ban className="mr-2 h-4 w-4" />
            Suspender
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}