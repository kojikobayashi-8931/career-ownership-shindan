import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { ResultGate } from "@/components/result/result-gate";
import { ResultView } from "@/components/result/result-view";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "テスト結果",
  robots: { index: false, follow: false },
};

export default function ResultPage() {
  return (
    <>
      <SiteHeader />
      <ResultGate>
        <ResultView shareUrl={SITE_URL} />
      </ResultGate>
      <SiteFooter />
    </>
  );
}
