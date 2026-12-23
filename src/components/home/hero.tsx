import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2, Clock3, FileText, ListChecks, type LucideIcon } from "lucide-react";
import { ResumeBanner } from "@/components/quiz/resume-banner";
import { Button } from "@/components/ui/button";
import { currentEdition as edition } from "@/data";
import { estimateMinutes, formatMinutes } from "@/lib/quiz/modes";
import { cn, formatJpDate } from "@/lib/utils";
import { HeroVisual } from "./hero-visual";
import s from "./hero.module.css";

/** 年末年始向けの文言。時期が過ぎたらここを差し替える */
const COPY = {
  eyebrow: "年末年始 法改正チェック",
  lead: "年末年始の15分で、最新の法改正をまとめてチェック。",
  cta: "15分で腕試しする",
};

const NOTES = ["回答後に得点・解説・根拠資料を確認できます", "ログイン不要・回答状況はブラウザに自動保存されます"];

export function Hero() {
  const total = edition.questions.length;
  const facts: { icon: LucideIcon; label: string; value: React.ReactNode; note: string }[] = [
    { icon: FileText, label: "出題数", value: `全${total}問`, note: "幅広い法改正を出題" },
    { icon: ListChecks, label: "形式", value: "4択形式", note: "各問の正解は1つ" },
    { icon: Clock3, label: "所要時間", value: formatMinutes(estimateMinutes(total)), note: "途中保存可能" },
  ];

  return (
    <section className={cn(s.hero, "border-b border-line")}>
      <svg aria-hidden="true" viewBox="0 0 1440 300" preserveAspectRatio="none" className={s.waves}>
        <path d="M560 300C780 170 900 250 1090 170S1330 20 1440 0v300z" fill="#65b8b5" opacity=".1" />
        <path d="M700 300C900 200 1040 260 1200 190s170-80 240-90v200z" fill="#65b8b5" opacity=".12" />
        <path className={s.waveLine} d="M520 296C760 150 900 240 1090 158S1330 10 1440-8" fill="none" stroke="#65b8b5" strokeWidth="1.500" opacity=".45" />
      </svg>

      {/* スマートフォンでは コピー → イラスト → 概要・CTA の順に縦に並ぶ */}
      <div className="relative mx-auto grid max-w-6xl gap-x-10 px-4 pb-12 pt-9 sm:px-6 sm:pb-16 sm:pt-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:pt-14">
        <div className={s.rise}>
          <p className="inline-flex items-center gap-2 rounded-full border border-teal bg-white px-3.5 py-1 text-[13px] font-bold text-teal-700 sm:text-sm">
            <CalendarDays className="size-4" aria-hidden />
            {COPY.eyebrow}
          </p>
          <h1 className="mt-5 font-bold tracking-tight">
            <span className="block text-[25px] leading-[1.4] sm:text-[36px] sm:leading-[1.35]">
              <span className="font-num text-[1.12em] text-teal">2026</span>年を振り返り、
              <br />
              <span className="font-num text-[1.12em] text-teal">2027</span>年に備える
            </span>
            <span className="mt-2.5 block text-[31px] leading-[1.35] sm:mt-3 sm:text-[46px] sm:leading-[1.28]">
              人事・採用・労務
              <br />
              法改正理解度テスト
            </span>
          </h1>
          <p className="mt-4 text-pretty text-sm leading-relaxed sm:text-lg">{COPY.lead}</p>
          <p className="mt-1.5 text-xs text-ink">{formatJpDate(edition.baseDate)}時点の情報に基づくテスト</p>
        </div>

        <div className="mt-7 self-center lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <HeroVisual />
        </div>

        <div className={cn(s.rise, s.d3, "mt-7 lg:mt-8")}>
          <dl className="grid grid-cols-3 gap-2 sm:gap-3">
            {facts.map(({ icon: Icon, label, value, note }) => (
              <div
                key={label}
                className="flex flex-col items-center rounded-xl border border-line bg-white px-1.5 py-3.5 text-center shadow-[0_4px_14px_rgb(44_62_80/0.07)] sm:px-3 sm:py-4"
              >
                <dt className="flex items-center gap-1 text-[11px] text-ink sm:text-xs">
                  <Icon className="size-4 text-teal sm:size-[18px]" strokeWidth={1.75} aria-hidden />
                  {label}
                </dt>
                <dd className="mt-1">
                  <span className="font-num block whitespace-nowrap text-[17px] font-bold text-navy sm:text-[21px]">{value}</span>
                  <span className="mt-0.5 block text-balance text-[11px] leading-snug sm:text-xs">{note}</span>
                </dd>
              </div>
            ))}
          </dl>

          <ul className="mt-5 space-y-1.5 text-[13px] sm:text-sm">
            {NOTES.map((t) => (
              <li key={t} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-teal" aria-hidden />
                {t}
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Button
              asChild
              size="lg"
              className="group w-full text-[19px] font-bold shadow-[0_4px_12px_rgb(45_139_146/0.22)] transition-[translate,box-shadow,background-color] duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgb(45_139_146/0.34)] motion-reduce:hover:translate-y-0 sm:w-auto sm:min-w-80"
            >
              <Link href="/modes">
                {COPY.cta}
                <ArrowRight
                  className="size-5! transition-transform duration-200 group-hover:translate-x-[3px] motion-reduce:group-hover:translate-x-0"
                  aria-hidden
                />
              </Link>
            </Button>
            <ResumeBanner />
          </div>
          <p className="mt-2.5 text-center text-[13px] font-medium text-navy sm:text-left">全{total}問・途中保存できます</p>
          <p className="mt-1.5 text-xs leading-relaxed text-ink">
            ※詳細な結果・解説の表示には、会社名・会社メールアドレス・氏名の入力が必要です
          </p>
        </div>
      </div>
    </section>
  );
}
