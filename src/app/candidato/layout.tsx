import { requireRole } from "@/modules/auth/guards";
import { PanelHeader } from "@/components/panel-header";
export const instant = false;

export default async function CandidatoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireRole(["candidate"]);

  return (
    <div className="min-h-screen bg-muted/30">
      <PanelHeader
        areaTitle="Área do Candidato"
        userName={session.user.name}
        roleLabel="Candidato"
      />
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}