import Link from "next/link";
import { Store, LogIn, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <Store className="h-5 w-5 text-primary shrink-0" />
          <div className="leading-tight">
            <span className="block text-sm sm:text-base">
              Vitrine MEI & Empregos
            </span>
            <span className="block text-[11px] font-normal text-muted-foreground">
              São Lourenço da Mata – PE
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href="/vitrine" />}
          >
            Vitrine MEI
          </Button>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/login" />}
          >
            <LogIn className="mr-1.5 h-4 w-4" />
            Entrar
          </Button>
          <Button
            size="sm"
            className="hidden sm:inline-flex"
            nativeButton={false}
            render={<Link href="/cadastro" />}
          >
            <UserPlus className="mr-1.5 h-4 w-4" />
            Cadastrar
          </Button>
        </nav>
      </div>
    </header>
  );
}