import { requireRole } from "@/modules/auth/guards";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default async function EmpreendedorHomePage() {
  const session = await requireRole(["entrepreneur"]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Painel do Empreendedor</h1>
        <p className="text-sm text-muted-foreground">
          Bem-vindo, {session.user.name}. Gerencie sua vitrine verificada e suas vagas locais.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Minha Vitrine MEI (Fase 2)</CardTitle>
            <CardDescription>
              Cadastro de CNPJ, fotos, horários e status do Selo Verificado.
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Minhas Vagas (Fase 3)</CardTitle>
            <CardDescription>
              Publicação de vagas e visualização de currículos recebidos.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}