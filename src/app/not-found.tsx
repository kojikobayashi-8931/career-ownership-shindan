import { SiteHeader } from "@/components/site/site-header";
import { EmptyState } from "@/components/quiz/empty-state";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        <EmptyState title="ページが見つかりません" body="URLをご確認ください。" href="/" cta="トップへ戻る" />
      </main>
    </>
  );
}
