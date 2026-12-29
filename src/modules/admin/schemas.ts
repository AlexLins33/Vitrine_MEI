import { z } from "zod";

export const moderationDecisions = ["approve", "reject", "suspend"] as const;
export type ModerationDecision = (typeof moderationDecisions)[number];

export const moderateBusinessSchema = z
  .object({
    businessId: z.string().uuid("ID do negócio inválido."),
    decision: z.enum(moderationDecisions),
    reason: z
      .string()
      .trim()
      .max(1000, "O motivo pode ter no máximo 1000 caracteres.")
      .optional()
      .default(""),
  })
  .superRefine((data, ctx) => {
    if (
      (data.decision === "reject" || data.decision === "suspend") &&
      data.reason.length < 10
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reason"],
        message:
          "Informe um motivo detalhado (mínimo 10 caracteres) para orientar o empreendedor.",
      });
    }
  });

export type ModerateBusinessInput = z.infer<typeof moderateBusinessSchema>;