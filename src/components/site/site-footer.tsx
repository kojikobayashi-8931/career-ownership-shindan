import { currentEdition } from "@/data";
import { cn, formatJpDate } from "@/lib/utils";

export function SiteFooter({ wide = false }: { wide?: boolean }) {
  return (
    <footer className="border-t border-line bg-surface">
      <div className={cn("mx-auto space-y-2 px-4 py-8 text-xs leading-relaxed text-muted sm:px-6", wide ? "max-w-6xl" : "max-w-5xl")}>
        <p>
          本テストは{formatJpDate(currentEdition.baseDate)}
          時点の公開情報に基づいて作成しています。最新の法令・通達・行政資料は各根拠資料のリンク先でご確認ください。
        </p>
        <p>本テストの内容は一般的な情報提供を目的としたものであり、個別の事案に関する法的助言ではありません。</p>
        <p className="pt-2 text-[11px]">© 2026 NODIA Inc.</p>
      </div>
    </footer>
  );
}
