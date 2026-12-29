"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Upload,
  X,
  Building2,
} from "lucide-react";
import {
  lookupCnpjAction,
  saveBusinessAction,
} from "@/modules/directory/actions";
import { formatWhatsappInput } from "@/modules/directory/schemas";
import { formatCnpj } from "@/lib/validators/cnpj";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type OptionItem = {
  id: number;
  name: string;
  slug: string;
};

export type InitialBusinessData = {
  id: string;
  cnpj: string;
  tradeName: string;
  legalName: string;
  slug: string;
  categoryId: number;
  neighborhoodId: number;
  description: string;
  openingHours: string;
  whatsappNumber: string;
  instagramUrl: string | null;
  logoUrl: string | null;
  galleryUrls: string[];
  status: string;
  rejectionReason: string | null;
};

type BusinessFormProps = {
  initialBusiness: InitialBusinessData | null;
  categories: OptionItem[];
  neighborhoods: (OptionItem & { zone: string })[];
};

const MAX_GALLERY = 3;

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function getStatusMeta(status: string) {
  switch (status) {
    case "verified":
      return {
        label: "Verificado pela Sala",
        variant: "default" as const,
        description:
          "Seu negócio está visível na Vitrine Pública com o Selo Verificado.",
        icon: CheckCircle2,
        boxClass: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      };
    case "pending":
      return {
        label: "Em análise",
        variant: "secondary" as const,
        description:
          "Seu cadastro está na fila da Sala do Empreendedor para validação do CNPJ.",
        icon: Clock,
        boxClass: "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
      };
    case "suspended":
      return {
        label: "Suspenso",
        variant: "destructive" as const,
        description:
          "Cadastro suspenso pela administração. Entre em contato com a Sala do Empreendedor.",
        icon: ShieldAlert,
        boxClass: "border-destructive/40 bg-destructive/10 text-destructive",
      };
    default:
      return {
        label: "Ajuste solicitado",
        variant: "destructive" as const,
        description:
          "A Sala do Empreendedor pediu correções antes de aprovar sua vitrine.",
        icon: AlertCircle,
        boxClass: "border-destructive/40 bg-destructive/10 text-destructive",
      };
  }
}

export function BusinessForm({
  initialBusiness,
  categories,
  neighborhoods,
}: BusinessFormProps) {
  const router = useRouter();
  const isSuspended = initialBusiness?.status === "suspended";

  const [cnpj, setCnpj] = useState(
    initialBusiness ? formatCnpj(initialBusiness.cnpj) : ""
  );
  const [tradeName, setTradeName] = useState(initialBusiness?.tradeName ?? "");
  const [legalName, setLegalName] = useState(initialBusiness?.legalName ?? "");
  const [categoryId, setCategoryId] = useState(
    initialBusiness ? String(initialBusiness.categoryId) : ""
  );
  const [neighborhoodId, setNeighborhoodId] = useState(
    initialBusiness ? String(initialBusiness.neighborhoodId) : ""
  );
  const [openingHours, setOpeningHours] = useState(
    initialBusiness?.openingHours ?? ""
  );
  const [whatsappNumber, setWhatsappNumber] = useState(
    initialBusiness ? formatWhatsappInput(initialBusiness.whatsappNumber) : ""
  );
  const [instagramUrl, setInstagramUrl] = useState(
    initialBusiness?.instagramUrl ?? ""
  );
  const [description, setDescription] = useState(
    initialBusiness?.description ?? ""
  );

  // Estados de mídia (Logo + Galeria)
  const [existingLogoUrl, setExistingLogoUrl] = useState<string | null>(
    initialBusiness?.logoUrl ?? null
  );
  const [removeLogo, setRemoveLogo] = useState(false);
  const [newLogoFile, setNewLogoFile] = useState<File | null>(null);
  const [newLogoPreview, setNewLogoPreview] = useState<string | null>(null);

  const [keptGalleryUrls, setKeptGalleryUrls] = useState<string[]>(
    initialBusiness?.galleryUrls ?? []
  );
  const [newGalleryFiles, setNewGalleryFiles] = useState<File[]>([]);
  const [newGalleryPreviews, setNewGalleryPreviews] = useState<string[]>([]);

  // Feedbacks da BrasilAPI e do salvamento
  const [cnpjLoading, setCnpjLoading] = useState(false);
  const [cnpjInfo, setCnpjInfo] = useState<string | null>(null);
  const [cnpjError, setCnpjError] = useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const totalGalleryCount = keptGalleryUrls.length + newGalleryFiles.length;

  async function handleLookupCnpj() {
    setCnpjError(null);
    setCnpjInfo(null);
    setCnpjLoading(true);

    try {
      const result = await lookupCnpjAction(cnpj);

      if (!result.ok) {
        setCnpjError(result.error);
        return;
      }

      const info = result.data;
      if (info.legalName) setLegalName(info.legalName);
      if (info.tradeName) setTradeName(info.tradeName);

      // Tenta selecionar automaticamente o bairro caso coincida com a base de SLM
      if (info.neighborhood) {
        const target = normalizeText(info.neighborhood);
        const match = neighborhoods.find(
          (n) =>
            normalizeText(n.name) === target ||
            normalizeText(n.name).includes(target)
        );
        if (match) {
          setNeighborhoodId(String(match.id));
        }
      }

      const cityTag =
        info.city && info.state ? `${info.city}/${info.state}` : "Município N/I";
      const meiTag = info.isMei ? " • Optante MEI" : "";
      setCnpjInfo(
        `Receita Federal: ${info.registrationStatus} • ${cityTag}${meiTag}`
      );
    } catch {
      setCnpjError("Erro ao consultar CNPJ. Você pode preencher manualmente.");
    } finally {
      setCnpjLoading(false);
    }
  }

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      setServerError("O logo deve ter no máximo 3 MB.");
      return;
    }

    setServerError(null);
    setNewLogoFile(file);
    setNewLogoPreview(URL.createObjectURL(file));
    setRemoveLogo(false);
  }

  function handleRemoveLogo() {
    setNewLogoFile(null);
    setNewLogoPreview(null);
    setExistingLogoUrl(null);
    setRemoveLogo(true);
  }

  function handleAddGalleryFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const remainingSlots = MAX_GALLERY - totalGalleryCount;
    if (remainingSlots <= 0) {
      setServerError(`Limite de ${MAX_GALLERY} fotos na galeria atingido.`);
      return;
    }

    const accepted: File[] = [];
    for (const file of files.slice(0, remainingSlots)) {
      if (file.size > 3 * 1024 * 1024) {
        setServerError(`A imagem "${file.name}" excede 3 MB e foi ignorada.`);
        continue;
      }
      accepted.push(file);
    }

    if (accepted.length > 0) {
      setServerError(null);
      setNewGalleryFiles((prev) => [...prev, ...accepted]);
      setNewGalleryPreviews((prev) => [
        ...prev,
        ...accepted.map((f) => URL.createObjectURL(f)),
      ]);
    }

    e.target.value = "";
  }

  function handleRemoveKeptGallery(urlToRemove: string) {
    setKeptGalleryUrls((prev) => prev.filter((url) => url !== urlToRemove));
  }

  function handleRemoveNewGallery(index: number) {
    setNewGalleryFiles((prev) => prev.filter((_, i) => i !== index));
    setNewGalleryPreviews((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSuspended) return;

    setFieldErrors({});
    setServerError(null);
    setSuccessMessage(null);
    setIsSaving(true);

    try {
      const formData = new FormData();
      formData.set("cnpj", cnpj);
      formData.set("tradeName", tradeName);
      formData.set("legalName", legalName);
      formData.set("categoryId", categoryId);
      formData.set("neighborhoodId", neighborhoodId);
      formData.set("openingHours", openingHours);
      formData.set("whatsappNumber", whatsappNumber);
      formData.set("instagramUrl", instagramUrl);
      formData.set("description", description);
      formData.set("keptGalleryUrls", JSON.stringify(keptGalleryUrls));
      formData.set("removeLogo", String(removeLogo));

      if (newLogoFile) {
        formData.set("logo", newLogoFile);
      }

      for (const file of newGalleryFiles) {
        formData.append("gallery", file);
      }

      const result = await saveBusinessAction(formData);

      if (!result.ok) {
        setServerError(result.error);
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        return;
      }

      setSuccessMessage(result.message);
      setNewLogoFile(null);
      setNewLogoPreview(null);
      setNewGalleryFiles([]);
      setNewGalleryPreviews([]);
      router.refresh();
    } catch {
      setServerError(
        "Erro inesperado ao enviar o formulário. Verifique o tamanho das imagens e tente novamente."
      );
    } finally {
      setIsSaving(false);
    }
  }

  const statusMeta = initialBusiness
    ? getStatusMeta(initialBusiness.status)
    : null;
  const StatusIcon = statusMeta?.icon;
  const activeLogoPreview = newLogoPreview ?? existingLogoUrl;

  return (
    <div className="space-y-6">
      {/* Banner de Status atual do negócio */}
      {initialBusiness && statusMeta && StatusIcon && (
        <div
          className={`flex flex-col gap-2 rounded-lg border p-4 text-sm ${statusMeta.boxClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-medium">
              <StatusIcon className="h-4 w-4 shrink-0" />
              <span>Status da sua vitrine</span>
            </div>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          </div>
          <p className="text-xs opacity-90">{statusMeta.description}</p>
          {initialBusiness.rejectionReason && (
            <div className="mt-1 rounded-md bg-background/80 p-3 text-xs text-foreground">
              <strong>Observação da Sala do Empreendedor:</strong>{" "}
              {initialBusiness.rejectionReason}
            </div>
          )}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Building2 className="h-5 w-5" />
            {initialBusiness
              ? "Editar dados da minha Vitrine MEI"
              : "Cadastrar meu negócio na Vitrine MEI"}
          </CardTitle>
          <CardDescription>
            Preencha os dados do seu empreendimento em São Lourenço da Mata. Após
            a conferência do CNPJ pela Sala do Empreendedor, seu negócio ganha o
            Selo Verificado.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-6">
            {serverError && (
              <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            {successMessage && (
              <div className="flex items-start gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Bloco 1: CNPJ + Consulta BrasilAPI */}
            <div className="space-y-2">
              <Label htmlFor="cnpj">CNPJ *</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="cnpj"
                  placeholder="00.000.000/0001-00"
                  value={cnpj}
                  onChange={(e) => setCnpj(formatCnpj(e.target.value))}
                  disabled={isSaving || isSuspended}
                  inputMode="numeric"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleLookupCnpj}
                  disabled={cnpjLoading || isSaving || isSuspended}
                  className="shrink-0"
                >
                  {cnpjLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="mr-2 h-4 w-4" />
                  )}
                  Buscar CNPJ
                </Button>
              </div>
              {cnpjInfo && (
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  {cnpjInfo}
                </p>
              )}
              {cnpjError && (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  {cnpjError}
                </p>
              )}
              {fieldErrors.cnpj && (
                <p className="text-xs text-destructive">{fieldErrors.cnpj}</p>
              )}
            </div>

            {/* Bloco 2: Nomes */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tradeName">Nome Fantasia (como o cliente conhece) *</Label>
                <Input
                  id="tradeName"
                  placeholder="Ex.: Salão da Maria"
                  value={tradeName}
                  onChange={(e) => setTradeName(e.target.value)}
                  disabled={isSaving || isSuspended}
                />
                {fieldErrors.tradeName && (
                  <p className="text-xs text-destructive">
                    {fieldErrors.tradeName}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="legalName">Razão Social (como está no CNPJ) *</Label>
                <Input
                  id="legalName"
                  placeholder="Ex.: MARIA DA SILVA 12345678900"
                  value={legalName}
                  onChange={(e) => setLegalName(e.target.value)}
                  disabled={isSaving || isSuspended}
                />
                {fieldErrors.legalName && (
                  <p className="text-xs text-destructive">
                    {fieldErrors.legalName}
                  </p>
                )}
              </div>
            </div>

            {/* Bloco 3: Categoria e Bairro */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="categoryId">Categoria *</Label>
                <select
                  id="categoryId"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  disabled={isSaving || isSuspended}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
                >
                  <option value="">Selecione uma categoria</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.categoryId && (
                  <p className="text-xs text-destructive">
                    {fieldErrors.categoryId}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="neighborhoodId">Bairro em São Lourenço da Mata *</Label>
                <select
                  id="neighborhoodId"
                  value={neighborhoodId}
                  onChange={(e) => setNeighborhoodId(e.target.value)}
                  disabled={isSaving || isSuspended}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
                >
                  <option value="">Selecione seu bairro</option>
                  {neighborhoods.map((nb) => (
                    <option key={nb.id} value={nb.id}>
                      {nb.name} ({nb.zone})
                    </option>
                  ))}
                </select>
                {fieldErrors.neighborhoodId && (
                  <p className="text-xs text-destructive">
                    {fieldErrors.neighborhoodId}
                  </p>
                )}
              </div>
            </div>

            {/* Bloco 4: Contato e Horários */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="whatsappNumber">WhatsApp Comercial *</Label>
                <Input
                  id="whatsappNumber"
                  placeholder="(81) 99999-9999"
                  value={whatsappNumber}
                  onChange={(e) =>
                    setWhatsappNumber(formatWhatsappInput(e.target.value))
                  }
                  disabled={isSaving || isSuspended}
                  inputMode="tel"
                />
                {fieldErrors.whatsappNumber && (
                  <p className="text-xs text-destructive">
                    {fieldErrors.whatsappNumber}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="instagramUrl">Instagram (opcional)</Label>
                <Input
                  id="instagramUrl"
                  placeholder="@seunegocio ou link completo"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  disabled={isSaving || isSuspended}
                />
                {fieldErrors.instagramUrl && (
                  <p className="text-xs text-destructive">
                    {fieldErrors.instagramUrl}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="openingHours">Horário de funcionamento *</Label>
              <Input
                id="openingHours"
                placeholder="Ex.: Seg a Sex das 8h às 18h | Sáb das 8h às 13h"
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                disabled={isSaving || isSuspended}
              />
              {fieldErrors.openingHours && (
                <p className="text-xs text-destructive">
                  {fieldErrors.openingHours}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">
                Descrição dos produtos e serviços *
              </Label>
              <Textarea
                id="description"
                rows={4}
                placeholder="Conte o que você oferece, diferenciais, se faz entrega no bairro, formas de pagamento..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isSaving || isSuspended}
              />
              <p className="text-xs text-muted-foreground">
                Use palavras-chave que seus clientes costumam pesquisar (ex.:
                manicure, bolos sob encomenda, manutenção de ar-condicionado).
              </p>
              {fieldErrors.description && (
                <p className="text-xs text-destructive">
                  {fieldErrors.description}
                </p>
              )}
            </div>

            {/* Bloco 5: Logo */}
            <div className="space-y-2 border-t pt-4">
              <Label>Logo do negócio (JPG, PNG ou WebP até 3 MB)</Label>
              <div className="flex flex-wrap items-center gap-4">
                {activeLogoPreview ? (
                  <div className="relative h-20 w-20 overflow-hidden rounded-lg border bg-muted">
                    <img
                      src={activeLogoPreview}
                      alt="Prévia do logo"
                      className="h-full w-full object-cover"
                    />
                    {!isSuspended && (
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        className="absolute right-1 top-1 rounded-full bg-background/90 p-1 text-foreground shadow hover:bg-destructive hover:text-destructive-foreground"
                        title="Remover logo"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
                    Sem logo
                  </div>
                )}

                <div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium hover:bg-muted">
                    <Upload className="h-3.5 w-3.5" />
                    {activeLogoPreview ? "Trocar logo" : "Enviar logo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleLogoChange}
                      disabled={isSaving || isSuspended}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Bloco 6: Galeria (até 3 fotos) */}
            <div className="space-y-2 border-t pt-4">
              <div className="flex items-center justify-between">
                <Label>
                  Fotos dos produtos ou espaço ({totalGalleryCount}/{MAX_GALLERY})
                </Label>
                {totalGalleryCount < MAX_GALLERY && !isSuspended && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted">
                    <Upload className="h-3.5 w-3.5" />
                    Adicionar foto
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleAddGalleryFiles}
                      disabled={isSaving}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {totalGalleryCount === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Nenhuma foto adicionada. Você pode enviar até {MAX_GALLERY}{" "}
                  imagens (JPG, PNG ou WebP até 3 MB cada).
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  {keptGalleryUrls.map((url) => (
                    <div
                      key={url}
                      className="relative aspect-square overflow-hidden rounded-lg border bg-muted"
                    >
                      <img
                        src={url}
                        alt="Foto do negócio"
                        className="h-full w-full object-cover"
                      />
                      {!isSuspended && (
                        <button
                          type="button"
                          onClick={() => handleRemoveKeptGallery(url)}
                          className="absolute right-1 top-1 rounded-full bg-background/90 p-1 shadow hover:bg-destructive hover:text-destructive-foreground"
                          title="Remover foto"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}

                  {newGalleryPreviews.map((previewUrl, idx) => (
                    <div
                      key={previewUrl}
                      className="relative aspect-square overflow-hidden rounded-lg border border-primary/50 bg-muted"
                    >
                      <img
                        src={previewUrl}
                        alt={`Nova foto ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-1 left-1 rounded bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">
                        Nova
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveNewGallery(idx)}
                        className="absolute right-1 top-1 rounded-full bg-background/90 p-1 shadow hover:bg-destructive hover:text-destructive-foreground"
                        title="Remover foto"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:justify-between">
            <p className="text-xs text-muted-foreground">
              * Campos obrigatórios. As imagens passam por validação de segurança
              no servidor.
            </p>
            <Button
              type="submit"
              disabled={isSaving || isSuspended}
              className="w-full sm:w-auto"
            >
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {initialBusiness ? "Salvar alterações" : "Enviar para curadoria"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}