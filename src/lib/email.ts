import { Resend } from "resend";

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const defaultFrom =
  process.env.EMAIL_FROM ?? "Vitrine MEI SLM <onboarding@resend.dev>";

type SendEmailParams = {
  to: string;
  subject: string;
  html: string;
  devActionLink?: string;
};

export async function sendEmail({
  to,
  subject,
  html,
  devActionLink,
}: SendEmailParams) {
  // Em desenvolvimento, imprime o link no terminal para facilitar testes com qualquer e-mail
  if (process.env.NODE_ENV !== "production" && devActionLink) {
    console.log("\n==========================================");
    console.log(`[DEV EMAIL] Para: ${to}`);
    console.log(`[DEV EMAIL] Assunto: ${subject}`);
    console.log(`[DEV EMAIL] Link direto: ${devActionLink}`);
    console.log("==========================================\n");
  }

  if (!resend) {
    console.warn("RESEND_API_KEY não configurada — envio real ignorado.");
    return;
  }

  const { error } = await resend.emails.send({
    from: defaultFrom,
    to,
    subject,
    html,
  });

  if (error) {
    console.error("Erro ao enviar e-mail via Resend:", error);
  }
}