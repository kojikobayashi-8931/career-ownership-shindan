import Link from "next/link";
import { currentEdition } from "@/data";
import { cn } from "@/lib/utils";
import { NodiaLogo } from "./nodia-logo";

/** wide: トップ画面の広いレイアウトに左右の位置を合わせる */
export function SiteHeader({ children, wide = false }: { children?: React.ReactNode; wide?: boolean }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <div className={cn("mx-auto flex h-14 items-center justify-between gap-3 px-4 sm:px-6", wide ? "max-w-6xl" : "max-w-5xl")}>
        <Link href="/" className="flex h-11 min-w-0 items-center gap-3">
          <NodiaLogo />
          <span aria-hidden className="h-5 w-px shrink-0 bg-line" />
          <span className="truncate text-[13px] font-bold text-navy sm:text-sm">{currentEdition.shortTitle}</span>
          <span className="sr-only">トップへ戻る</span>
        </Link>
        {children}
      </div>
    </header>
  );
}
