import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export type UserRole = "candidate" | "entrepreneur" | "admin";

/** Retorna a rota inicial correta para cada perfil */
export function getDashboardPathByRole(role: string | null | undefined): string {
  switch (role) {
    case "admin":
      return "/admin-sala";
    case "entrepreneur":
      return "/empreendedor";
    case "candidate":
    default:
      return "/candidato";
  }
}

/** Lê e valida a sessão atual diretamente no servidor (PostgreSQL) */
export async function getServerSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  // Se não houver sessão ou se a conta foi marcada como excluída (LGPD)
  if (!session || session.user.deletedAt) {
    return null;
  }

  return session;
}

/** Exige apenas que o usuário esteja autenticado */
export async function requireAuth() {
  const session = await getServerSession();

  if (!session) {
    redirect("/login");
  }

  return session;
}

/** Exige autenticação + um dos perfis permitidos (RBAC real) */
export async function requireRole(allowedRoles: UserRole[]) {
  const session = await requireAuth();
  const userRole = session.user.role as UserRole;

  if (!allowedRoles.includes(userRole)) {
    // Redireciona o usuário de volta para o painel do próprio perfil
    redirect(getDashboardPathByRole(userRole));
  }

  return session;
}