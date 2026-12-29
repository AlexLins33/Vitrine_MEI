"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, businesses, users } from "@/db/schema";
import { requireRole } from "@/modules/auth/guards";
import {
  moderateBusinessSchema,
  type ModerateBusinessInput,
} from "@/modules/admin/schemas";
import { escapeHtml, sendEmail } from "@/lib/email";

export type ModerateBusinessActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

const DECISION_MAP = {
  approve: {
    nextStatus: "verified" as const,
    auditAction: "BUSINESS_VERIFIED",
    successMsg: "Negócio aprovado com sucesso! Selo Verificado ativado.",
  },
  reject: {
    nextStatus: "changes_requested" as const,
    auditAction: "BUSINESS_REJECTED",
    successMsg: "Pedido de ajuste registrado e enviado ao empreendedor.",
  },
  suspend: {
    nextStatus: "suspended" as const,
    auditAction: "BUSINESS_SUSPENDED",
    successMsg: "Cadastro suspenso e registrado na trilha de auditoria.",
  },
};

export async function moderateBusinessAction(
  input: ModerateBusinessInput
): Promise<ModerateBusinessActionResult> {
  // 1. Guarda RBAC obrigatória no servidor — apenas agentes da Sala (admin)
  const session = await requireRole(["admin"]);

  // 2. Validação Zod dos parâmetros
  const parsed = moderateBusinessSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dados inválidos para curadoria.",
    };
  }

  const { businessId, decision, reason } = parsed.data;
  const config = DECISION_MAP[decision];

  // 3. Busca o negócio e o e-mail do dono para auditoria e notificação
  const [record] = await db
    .select({
      id: businesses.id,
      tradeName: businesses.tradeName,
      cnpj: businesses.cnpj,
      slug: businesses.slug,
      status: businesses.status,
      ownerName: users.name,
      ownerEmail: users.email,
    })
    .from(businesses)
    .innerJoin(users, eq(businesses.ownerId, users.id))
    .where(eq(businesses.id, businessId))
    .limit(1);

  if (!record) {
    return { ok: false, error: "Negócio não encontrado na base de dados." };
  }

  const previousStatus = String(record.status);

  // 4. Transação atômica: atualiza o MEI e grava trilha imutável em audit_logs
  try {
    await db.transaction(async (tx) => {
      await tx
        .update(businesses)
        .set({
          status: config.nextStatus,
          rejectionReason: decision === "approve" ? null : reason,
          verifiedAt: decision === "approve" ? new Date() : null,
        })
        .where(eq(businesses.id, businessId));

      await tx.insert(auditLogs).values({
        actorId: session.user.id,
        action: config.auditAction,
        targetType: "business",
        targetId: businessId,
        details: {
          previousStatus,
          newStatus: config.nextStatus,
          cnpj: record.cnpj,
          tradeName: record.tradeName,
          reason: decision === "approve" ? null : reason,
        },
      });
    });
  } catch (err) {
    console.error("Erro na transação de curadoria:", err);
    return {
      ok: false,
      error: "Erro ao salvar decisão no banco de dados. Tente novamente.",
    };
  }

  // 5. Envio de e-mail transacional via Resend (fora da transação para não travar o banco)
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ).replace(/\/+$/, "");
  const manageUrl = `${appUrl}/empreendedor/negocio`;

  const safeOwner = escapeHtml(record.ownerName);
  const safeTradeName = escapeHtml(record.tradeName);
  const safeReason = escapeHtml(reason);

  try {
    if (decision === "approve") {
      await sendEmail({
        to: record.ownerEmail,
        subject: `Selo Verificado aprovado — ${record.tradeName}`,
        devActionLink: manageUrl,
        html: `
          <div style="font-family: sans-serif; max-width: 540px; margin: 0 auto;">
            <h2>Parabéns! Sua vitrine foi verificada</h2>
            <p>Olá, ${safeOwner}.</p>
            <p>A Sala do Empreendedor de São Lourenço da Mata aprovou o cadastro de <strong>${safeTradeName}</strong>.</p>
            <p>Seu negócio agora possui o <strong>Selo Verificado</strong> e está liberado para exibição na Vitrine Pública.</p>
            <p style="margin: 24px 0;">
              <a href="${manageUrl}" style="background: #0f172a; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 6px; display: inline-block;">
                Acessar minha vitrine
              </a>
            </p>
          </div>
        `,
      });
    } else if (decision === "reject") {
      await sendEmail({
        to: record.ownerEmail,
        subject: `Ajuste solicitado na sua vitrine — ${record.tradeName}`,
        devActionLink: manageUrl,
        html: `
          <div style="font-family: sans-serif; max-width: 540px; margin: 0 auto;">
            <h2>Ajuste necessário no seu cadastro</h2>
            <p>Olá, ${safeOwner}.</p>
            <p>A Sala do Empreendedor analisou o cadastro de <strong>${safeTradeName}</strong> e solicitou uma correção antes de liberar o Selo Verificado:</p>
            <blockquote style="border-left: 4px solid #dc2626; margin: 16px 0; padding: 10px 14px; background: #fef2f2; color: #7f1d1d;">
              ${safeReason}
            </blockquote>
            <p>Corrija as informações no seu painel para enviar novamente para análise:</p>
            <p style="margin: 24px 0;">
              <a href="${manageUrl}" style="background: #0f172a; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 6px; display: inline-block;">
                Corrigir meu cadastro
              </a>
            </p>
          </div>
        `,
      });
    } else {
      await sendEmail({
        to: record.ownerEmail,
        subject: `Cadastro suspenso — ${record.tradeName}`,
        devActionLink: manageUrl,
        html: `
          <div style="font-family: sans-serif; max-width: 540px; margin: 0 auto;">
            <h2>Aviso da Sala do Empreendedor</h2>
            <p>Olá, ${safeOwner}.</p>
            <p>O cadastro de <strong>${safeTradeName}</strong> foi suspenso temporariamente pela curadoria:</p>
            <blockquote style="border-left: 4px solid #dc2626; margin: 16px 0; padding: 10px 14px; background: #fef2f2; color: #7f1d1d;">
              ${safeReason}
            </blockquote>
            <p>Para regularizar a situação, entre em contato com a Sala do Empreendedor de São Lourenço da Mata.</p>
          </div>
        `,
      });
    }
  } catch (mailErr) {
    console.error("Falha ao enviar e-mail de curadoria:", mailErr);
  }

  // 6. Revalida todas as rotas afetadas
  revalidatePath("/admin-sala");
  revalidatePath("/admin-sala/curadoria");
  revalidatePath("/empreendedor");
  revalidatePath("/empreendedor/negocio");

  return { ok: true, message: config.successMsg };
}