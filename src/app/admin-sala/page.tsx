import { requireRole } from "@/modules/auth/guards";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export default async function AdminSalaHomePage() {
  const session = await requireRole(["admin"]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Painel da Sala do Empreendedor</h1>
        <p className="text-sm text-muted-foreground">
          Operador conectado: {session.user.name}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Fila de Curadoria (Fase 2)</CardTitle>
            <CardDescription>
              Aprovação de MEIs com pré-validação de CNPJ e trilha de auditoria.
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Mural de Eventos (Fase 4)</CardTitle>
            <CardDescription>
              Publicação de cursos, feiras e gestão de inscritos.
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Indicadores BI (Fase 4)</CardTitle>
            <CardDescription>
              MEIs por bairro, cliques no WhatsApp e buscas sem oferta.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}