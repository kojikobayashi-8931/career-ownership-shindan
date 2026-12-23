import { Hero } from "@/components/home/hero";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { ShareButtons } from "@/components/site/share-buttons";
import { ZodiacSeal } from "@/components/site/zodiac-seal";
import { currentEdition as edition } from "@/data";
import { SITE_URL } from "@/lib/site";

export default function HomePage() {
  return (
    <>
      <SiteHeader wide />
      <main id="main" className="flex-1">
        <Hero />

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16" aria-labelledby="target-heading">
          <h2 id="target-heading" className="text-lg font-bold">
            想定する受験者
          </h2>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {[
              "企業の人事・採用・労務担当者",
              "人事責任者・HRBP",
              "人材紹介・人材派遣事業者",
              "RPO・採用支援事業者",
              "HR Tech事業者",
            ].map((t) => (
              <li key={t} className="rounded-lg border border-line px-4 py-3 text-sm text-navy">
                {t}
              </li>
            ))}
          </ul>

          <h2 className="mt-12 text-lg font-bold">出題範囲</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {edition.yearGroups.map((g) => {
              const n = edition.questions.filter((q) => q.yearGroupId === g.id).length;
              return (
                <div key={g.id} className="rounded-xl border border-line p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-bold">
                      {g.zodiac && <ZodiacSeal zodiac={g.zodiac} className="text-lg" />}
                      {g.label}
                    </h3>
                    <span className="text-sm text-muted">
                      <span className="font-num text-base font-semibold text-navy">{n}</span> 問
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed">{g.scope}</p>
                </div>
              );
            })}
          </div>

          <h2 className="mt-12 text-lg font-bold">このテストをシェアする</h2>
          <ShareButtons url={SITE_URL} text={`${edition.title}｜${edition.subtitle}`} className="mt-5 max-w-md" />
        </section>
      </main>
      <SiteFooter wide />
    </>
  );
}
