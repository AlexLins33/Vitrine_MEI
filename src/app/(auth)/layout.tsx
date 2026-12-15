import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "@/modules/auth/guards";
export const instant = false;

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (session) {
    redirect("/painel");
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/40 px-4 py-10">
      <div className="mb-6 text-center">
        <Link href="/" className="text-xl font-bold tracking-tight">
          Vitrine MEI &amp; Empregos
        </Link>
        <p className="text-sm text-muted-foreground mt-1">
          São Lourenço da Mata – PE
        </p>
      </div>

      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}