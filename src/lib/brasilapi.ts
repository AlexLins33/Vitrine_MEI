import { cleanCnpj, isValidCnpj } from "@/lib/validators/cnpj";

export type CnpjLookupData = {
  cnpj: string;
  legalName: string;
  tradeName: string;
  registrationStatus: string;
  isActive: boolean;
  isMei: boolean | null;
  city: string;
  state: string;
  neighborhood: string;
  street: string;
  number: string;
  cnaeCode: string;
  cnaeDescription: string;
  startedAt: string | null;
};

export type CnpjLookupResult =
  | { ok: true; data: CnpjLookupData }
  | { ok: false; error: string };

type BrasilApiCnpjResponse = {
  cnpj: string;
  razao_social?: string;
  nome_fantasia?: string;
  descricao_situacao_cadastral?: string;
  situacao_cadastral?: number;
  opcao_pelo_mei?: boolean | null;
  municipio?: string;
  uf?: string;
  bairro?: string;
  logradouro?: string;
  numero?: string;
  cnae_fiscal?: number;
  cnae_fiscal_descricao?: string;
  data_inicio_atividade?: string;
};

export async function lookupCnpj(rawCnpj: string): Promise<CnpjLookupResult> {
  const digits = cleanCnpj(rawCnpj);

  if (!isValidCnpj(digits)) {
    return { ok: false, error: "CNPJ inválido matematicamente." };
  }

  try {
    const response = await fetch(
      `https://brasilapi.com.br/api/cnpj/v1/${digits}`,
      {
        headers: {
          Accept: "application/json",
          "User-Agent": "VitrineMEI-SLM/1.0",
        },
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      }
    );

    if (response.status === 404) {
      return {
        ok: false,
        error: "CNPJ não encontrado na base da Receita Federal.",
      };
    }

    if (response.status === 429) {
      return {
        ok: false,
        error: "Muitas consultas em sequência. Aguarde alguns segundos.",
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        error: "Serviço da Receita indisponível no momento. Tente novamente.",
      };
    }

    const raw = (await response.json()) as BrasilApiCnpjResponse;
    const statusText = raw.descricao_situacao_cadastral?.trim() || "DESCONHECIDA";

    return {
      ok: true,
      data: {
        cnpj: digits,
        legalName: raw.razao_social?.trim() || "",
        tradeName: raw.nome_fantasia?.trim() || raw.razao_social?.trim() || "",
        registrationStatus: statusText,
        isActive:
          raw.situacao_cadastral === 2 || statusText.toUpperCase() === "ATIVA",
        isMei: raw.opcao_pelo_mei ?? null,
        city: raw.municipio?.trim() || "",
        state: raw.uf?.trim() || "",
        neighborhood: raw.bairro?.trim() || "",
        street: raw.logradouro?.trim() || "",
        number: raw.numero?.trim() || "",
        cnaeCode: raw.cnae_fiscal ? String(raw.cnae_fiscal) : "",
        cnaeDescription: raw.cnae_fiscal_descricao?.trim() || "",
        startedAt: raw.data_inicio_atividade ?? null,
      },
    };
  } catch {
    return {
      ok: false,
      error:
        "Não foi possível consultar a BrasilAPI agora. Você ainda pode preencher os dados manualmente.",
    };
  }
}