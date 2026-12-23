import Image from "next/image";
import { cn } from "@/lib/utils";

/** NODIA ロゴ。ロゴガイドラインに従い、必ず白背景の上に置くこと */
export function NodiaLogo({ className }: { className?: string }) {
  return (
    <Image
      src="/nodia-logo.png"
      alt="NODIA"
      width={567}
      height={120}
      priority
      unoptimized
      className={cn("h-[18px] w-auto shrink-0 sm:h-[22px]", className)}
    />
  );
}
