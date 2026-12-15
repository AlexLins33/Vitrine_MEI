import { z } from "zod";

export const publicRoles = ["candidate", "entrepreneur"] as const;
export type PublicRole = (typeof publicRoles)[number];

export const signUpSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Informe seu nome completo (mínimo 3 caracteres).")
      .max(120, "Nome muito longo."),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Informe um e-mail válido."),
    password: z
      .string()
      .min(8, "A senha deve ter no mínimo 8 caracteres.")
      .max(100, "Senha muito longa."),
    confirmPassword: z.string(),
    role: z.enum(publicRoles, {
      message: "Escolha se você é Candidato ou Empreendedor.",
    }),
    acceptPrivacy: z
      .boolean()
      .refine((val) => val === true, {
        message: "Você precisa concordar com a Política de Privacidade (LGPD).",
      }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Informe um e-mail válido."),
  password: z.string().min(1, "Informe sua senha."),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;

/** Extrai o primeiro erro por campo para exibir abaixo de cada input */
export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Informe um e-mail válido."),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "A nova senha deve ter no mínimo 8 caracteres.")
      .max(100, "Senha muito longa."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

export function extractFieldErrors(
  issues: z.ZodIssue[]
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const field = String(issue.path[0] ?? "form");
    if (!fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }
  return fieldErrors;
}