import { requireRole } from "@/modules/auth/guards";
import { PanelHeader } from "@/components/panel-header";
export const instant = false;

export default async function EmpreendedorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireRole(["entrepreneur"]);

  return (
    <div className="min-h-screen bg-muted/30">
      <PanelHeader
        areaTitle="Área do Empreendedor / MEI"
        userName={session.user.name}
        roleLabel="Empreendedor"
      />
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}