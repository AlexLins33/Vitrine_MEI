import { z } from "zod";

/** Remove pontos, barras e traços, deixando apenas números */
export function cleanCnpj(value: string): string {
  return value.replace(/\D/g, "");
}

/** Formata 14 dígitos no padrão 00.000.000/0000-00 */
export function formatCnpj(value: string): string {
  const digits = cleanCnpj(value).slice(0, 14);
  return digits
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

/** Valida matematicamente os 2 dígitos verificadores do CNPJ */
export function isValidCnpj(value: string): boolean {
  const digits = cleanCnpj(value);

  if (digits.length !== 14) return false;

  // Rejeita sequências repetidas (ex: 11111111111111)
  if (/^(\d)\1{13}$/.test(digits)) return false;

  const calcDigit = (base: string, weights: number[]): number => {
    const sum = base
      .split("")
      .reduce((acc, num, idx) => acc + Number(num) * weights[idx], 0);
    const remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };

  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const digit1 = calcDigit(digits.slice(0, 12), weights1);
  if (digit1 !== Number(digits[12])) return false;

  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const digit2 = calcDigit(digits.slice(0, 13), weights2);
  return digit2 === Number(digits[13]);
}

/** Schema Zod pronto para reutilizar em qualquer formulário com CNPJ */
export const cnpjSchema = z
  .string()
  .transform(cleanCnpj)
  .refine(isValidCnpj, { message: "Informe um CNPJ válido." });