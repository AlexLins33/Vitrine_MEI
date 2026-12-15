"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import {
  Briefcase,
  Store,
  Loader2,
  AlertCircle,
  MailCheck,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  signUpSchema,
  extractFieldErrors,
  type PublicRole,
} from "@/modules/auth/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function CadastroPage() {
  const turnstileRef = useRef<TurnstileInstance | null>(null);

  const [role, setRole] = useState<PublicRole>("candidate");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [successEmail, setSuccessEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFieldErrors({});
    setServerError(null);

    const parsed = signUpSchema.safeParse({
      name,
      email,
      password,
      confirmPassword,
      role,
      acceptPrivacy,
    });

    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error.issues));
      return;
    }

    if (!turnstileToken) {
      setServerError("Aguarde a verificação de segurança (anti-bot) concluir.");
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await authClient.signUp.email({
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        role: parsed.data.role,
        callbackURL: "/painel",
        fetchOptions: {
          headers: {
            "x-captcha-response": turnstileToken,
          },
        },
      });

      if (error) {
        setServerError(
          error.message || "Não foi possível criar a conta. Verifique os dados."
        );
        turnstileRef.current?.reset();
        setTurnstileToken(null);
        return;
      }

      setSuccessEmail(parsed.data.email);
    } catch {
      setServerError("Erro inesperado de conexão. Tente novamente.");
      turnstileRef.current?.reset();
      setTurnstileToken(null);
    } finally {
      setIsLoading(false);
    }
  }

  if (successEmail) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-primary">
            <MailCheck className="h-5 w-5" />
            <CardTitle className="text-xl">Confirme seu e-mail</CardTitle>
          </div>
          <CardDescription>
            Enviamos um link de confirmação para <strong>{successEmail}</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>
            Abra sua caixa de entrada (ou spam) e clique no link para ativar sua
            conta e acessar o painel.
          </p>
        </CardContent>
        <CardFooter>
          <Button
  variant="outline"
  className="w-full"
  nativeButton={false}
  render={<Link href="/login" />}
>
  Voltar para o login
</Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Criar conta</CardTitle>
        <CardDescription>
          Escolha seu perfil para acessar a plataforma de São Lourenço da Mata.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-4">
          {serverError && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <div className="space-y-2">
            <Label>Como você quer usar a plataforma?</Label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("candidate")}
                className={`flex flex-col items-center gap-1.5 rounded-lg border p-3 text-center transition-colors ${
                  role === "candidate"
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border hover:bg-muted/60"
                }`}
              >
                <Briefcase className="h-5 w-5" />
                <span className="text-sm font-medium">Candidato</span>
                <span className="text-xs text-muted-foreground">
                  Currículo e vagas
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRole("entrepreneur")}
                className={`flex flex-col items-center gap-1.5 rounded-lg border p-3 text-center transition-colors ${
                  role === "entrepreneur"
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border hover:bg-muted/60"
                }`}
              >
                <Store className="h-5 w-5" />
                <span className="text-sm font-medium">Empreendedor</span>
                <span className="text-xs text-muted-foreground">
                  Vitrine MEI e vagas
                </span>
              </button>
            </div>
            {fieldErrors.role && (
              <p className="text-xs text-destructive">{fieldErrors.role}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="name">Nome completo</Label>
            <Input
              id="name"
              placeholder="Ex.: Maria da Silva"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isLoading}
            />
            {fieldErrors.name && (
              <p className="text-xs text-destructive">{fieldErrors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              placeholder="voce@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
            />
            {fieldErrors.email && (
              <p className="text-xs text-destructive">{fieldErrors.email}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              type="password"
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
            />
            {fieldErrors.password && (
              <p className="text-xs text-destructive">{fieldErrors.password}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Confirmar senha</Label>
            <Input
              id="confirmPassword"
              type="password"
              placeholder="Repita a senha"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isLoading}
            />
            {fieldErrors.confirmPassword && (
              <p className="text-xs text-destructive">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <div className="space-y-1 pt-1">
            <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={acceptPrivacy}
                onChange={(e) => setAcceptPrivacy(e.target.checked)}
                disabled={isLoading}
                className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
              />
              <span>
                Concordo com o tratamento dos meus dados conforme a Política de
                Privacidade (LGPD) exclusivamente para uso da plataforma.
              </span>
            </label>
            {fieldErrors.acceptPrivacy && (
              <p className="text-xs text-destructive">
                {fieldErrors.acceptPrivacy}
              </p>
            )}
          </div>

          <div className="flex justify-center pt-1">
            <Turnstile
              ref={turnstileRef}
              siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!}
              onSuccess={(token) => setTurnstileToken(token)}
              onExpire={() => setTurnstileToken(null)}
              onError={() => setTurnstileToken(null)}
            />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 pt-2">
          <Button
            type="submit"
            className="w-full"
            disabled={isLoading || !turnstileToken}
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Criar minha conta
          </Button>
          <p className="text-sm text-center text-muted-foreground">
            Já possui conta?{" "}
            <Link
              href="/login"
              className="font-medium text-primary hover:underline"
            >
              Entrar
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}