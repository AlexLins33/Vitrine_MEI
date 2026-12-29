import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { captcha } from "better-auth/plugins";
import { db } from "@/db";
import { users, sessions, accounts, verifications } from "@/db/schema";
import { sendEmail } from "@/lib/email";
import {escapeHtml} from "@/lib/email";

export const auth = betterAuth({
  trustedOrigins: [
    "http://localhost:3000",
    "http://100.80.207.92:3000", // Mesmo IP do Tailscale do notebook + porta 3000
  ],
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: true,
    async sendResetPassword({ user, url }) {
      await sendEmail({
        to: user.email,
        subject: "Redefinição de senha — Vitrine MEI & Empregos",
        devActionLink: url,
        html: `
          <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto;">
            <h2>Redefinir sua senha</h2>
            <p>Olá, ${escapeHtml(user.name)}. Recebemos um pedido para alterar a senha da sua conta.</p>
            <p style="margin: 24px 0;">
              <a href="${url}" style="background: #0f172a; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 6px; display: inline-block;">
                Criar nova senha
              </a>
            </p>
            <p style="font-size: 12px; color: #64748b;">
              Se você não solicitou isso, basta ignorar este e-mail.
            </p>
          </div>
        `,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    async sendVerificationEmail({ user, url }) {
      await sendEmail({
        to: user.email,
        subject: "Confirme seu e-mail — Vitrine MEI & Empregos",
        devActionLink: url,
        html: `
          <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto;">
            <h2>Bem-vindo(a) à plataforma!</h2>
            <p>Olá, ${escapeHtml(user.name)}. Clique no botão abaixo para confirmar seu e-mail e liberar seu acesso:</p>
            <p style="margin: 24px 0;">
              <a href="${url}" style="background: #0f172a; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 6px; display: inline-block;">
                Confirmar meu e-mail
              </a>
            </p>
            <p style="font-size: 12px; color: #64748b;">
              São Lourenço da Mata – PE
            </p>
          </div>
        `,
      });
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "candidate",
        input: true,
      },
      deletedAt: {
        type: "date",
        required: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const allowedPublicRoles = ["candidate", "entrepreneur"];
          const safeRole = allowedPublicRoles.includes(user.role as string)
            ? user.role
            : "candidate";

          return {
            data: {
              ...user,
              role: safeRole,
            },
          };
        },
      },
    },
  },
  advanced: {
    database: {
      generateId: () => crypto.randomUUID(),
    },
  },
  plugins: [
    captcha({
      provider: "cloudflare-turnstile",
      secretKey: process.env.TURNSTILE_SECRET_KEY!,
    }),
    // nextCookies() deve ficar sempre por último
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
export type AuthUser = typeof auth.$Infer.Session.user;