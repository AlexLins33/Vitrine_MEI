import Link from "next/link";
import { LogoutButton } from "./logout-button";

type PanelHeaderProps = {
  areaTitle: string;
  userName: string;
  roleLabel: string;
};

export function PanelHeader({
  areaTitle,
  userName,
  roleLabel,
}: PanelHeaderProps) {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <div>
          <Link href="/" className="text-sm font-semibold tracking-tight">
            Vitrine MEI &amp; Empregos
          </Link>
          <p className="text-xs text-muted-foreground">{areaTitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium leading-none">{userName}</p>
            <p className="text-xs text-muted-foreground mt-1">{roleLabel}</p>
          </div>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}