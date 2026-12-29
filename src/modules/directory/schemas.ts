import { z } from "zod";
import { cnpjSchema } from "@/lib/validators/cnpj";

/** Limpa e normaliza telefone brasileiro para 55 + DDD + número (12 ou 13 dígitos) */
export function normalizeWhatsapp(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  return digits;
}

/** Formata para exibição amigável no input: (81) 99999-9999 */
export function formatWhatsappInput(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("55") && digits.length > 11) {
    digits = digits.slice(2);
  }
  digits = digits.slice(0, 11);

  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

/** Aceita @perfil, perfil ou URL completa do Instagram; devolve URL padronizada ou null */
function normalizeInstagram(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("@")) {
    const handle = trimmed.slice(1).trim();
    return handle ? `https://instagram.com/${handle}` : null;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (/^(www\.)?instagram\.com\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }

  return `https://instagram.com/${trimmed}`;
}

export const businessFormSchema = z.object({
  cnpj: cnpjSchema,
  tradeName: z
    .string()
    .trim()
    .min(2, "Informe o nome fantasia (mínimo 2 caracteres).")
    .max(150, "Nome fantasia muito longo (máximo 150 caracteres)."),
  legalName: z
    .string()
    .trim()
    .min(3, "Informe a razão social (mínimo 3 caracteres).")
    .max(180, "Razão social muito longa (máximo 180 caracteres)."),
  categoryId: z
    .string()
    .regex(/^\d+$/, "Selecione uma categoria.")
    .transform(Number)
    .refine((n) => n > 0, "Selecione uma categoria."),
  neighborhoodId: z
    .string()
    .regex(/^\d+$/, "Selecione o bairro em São Lourenço da Mata.")
    .transform(Number)
    .refine((n) => n > 0, "Selecione o bairro em São Lourenço da Mata."),
  description: z
    .string()
    .trim()
    .min(20, "Descreva seus produtos ou serviços com pelo menos 20 caracteres.")
    .max(1500, "Descrição muito longa (máximo 1500 caracteres)."),
  openingHours: z
    .string()
    .trim()
    .min(3, "Informe o horário de funcionamento (ex.: Seg a Sáb, 8h às 18h).")
    .max(200, "Horário muito longo (máximo 200 caracteres)."),
  whatsappNumber: z
    .string()
    .transform(normalizeWhatsapp)
    .refine(
      (val) => /^55\d{10,11}$/.test(val),
      "Informe um WhatsApp válido com DDD (ex.: (81) 99999-9999)."
    ),
  instagramUrl: z
    .string()
    .optional()
    .default("")
    .transform(normalizeInstagram)
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return (
            parsed.hostname === "instagram.com" ||
            parsed.hostname === "www.instagram.com"
          );
        } catch {
          return false;
        }
      },
      "Informe um @usuário ou link válido do Instagram."
    ),
});

export type BusinessFormParsed = z.infer<typeof businessFormSchema>;