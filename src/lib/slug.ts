import crypto from "node:crypto";

/** Converte qualquer texto em slug URL-safe sem acentos */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove acentos
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // troca símbolos/espaços por hífen
    .replace(/^-+|-+$/g, "") // remove hífens sobrando nas pontas
    .slice(0, 72);
}

/** Adiciona sufixo aleatório curto para resolver colisões de slug */
export function buildUniqueSlug(baseName: string, withSuffix = false): string {
  const base = slugify(baseName) || "negocio";
  if (!withSuffix) return base;

  const suffix = crypto.randomBytes(2).toString("hex"); // 4 caracteres hex
  return `${base}-${suffix}`;
}