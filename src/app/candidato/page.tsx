import { requireRole } from "@/modules/auth/guards";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default async function CandidatoHomePage() {
  const session = await requireRole(["candidate"]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Olá, {session.user.name}</h1>
        <p className="text-sm text-muted-foreground">
          Gerencie seu currículo em PDF e acompanhe suas candidaturas em São Lourenço da Mata.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Meu Currículo (Fase 3)</CardTitle>
            <CardDescription>
              Formulário guiado + geração instantânea em PDF padronizado.
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Minhas Candidaturas (Fase 3)</CardTitle>
            <CardDescription>
              Acompanhe o status das vagas locais em que você se inscreveu.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}