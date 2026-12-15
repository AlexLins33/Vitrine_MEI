import { requireRole } from "@/modules/auth/guards";
import { PanelHeader } from "@/components/panel-header";
export const instant = false;

export default async function AdminSalaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireRole(["admin"]);

  return (
    <div className="min-h-screen bg-muted/30">
      <PanelHeader
        areaTitle="Sala do Empreendedor — Gestão e Curadoria"
        userName={session.user.name}
        roleLabel="Agente / Admin"
      />
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}