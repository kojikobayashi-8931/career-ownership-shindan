import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { ModeSelector } from "@/components/quiz/mode-selector";
import { currentEdition } from "@/data";
import { getModes } from "@/lib/quiz/modes";

export const metadata: Metadata = {
  title: "テストモード選択",
  description: "総合テスト（全40問）、2026年振り返りテスト（26問）、2027年以降の法改正テスト（14問）から受験モードを選択できます。",
  alternates: { canonical: "/modes" },
};

export default function ModesPage() {
  const modes = getModes(currentEdition);
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <p className="text-xs font-medium tracking-wider text-teal">STEP 1</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">受験モードを選択</h1>
          <p className="mt-3 text-sm leading-relaxed">
            正答率に基づいて理解度ランクを判定するため、どのモードでも同じ基準で結果を確認できます。
          </p>
          <ModeSelector modes={modes} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
