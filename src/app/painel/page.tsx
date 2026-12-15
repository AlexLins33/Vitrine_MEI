import { redirect } from "next/navigation";
import { requireAuth, getDashboardPathByRole } from "@/modules/auth/guards";

export default async function PainelRedirectPage() {
  const session = await requireAuth();
  redirect(getDashboardPathByRole(session.user.role));
}