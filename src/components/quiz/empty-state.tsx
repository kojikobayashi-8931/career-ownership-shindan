import Link from "next/link";
import { Button } from "@/components/ui/button";

export function EmptyState({ title, body, href = "/modes", cta = "受験モードを選択する" }: {
  title: string;
  body: string;
  href?: string;
  cta?: string;
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed">{body}</p>
      <Button asChild className="mt-8">
        <Link href={href}>{cta}</Link>
      </Button>
    </div>
  );
}

export function LoadingState() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-10 sm:px-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">読み込み中</span>
      <div className="h-4 w-32 animate-pulse rounded bg-line" />
      <div className="h-6 w-3/4 animate-pulse rounded bg-line" />
      <div className="h-16 animate-pulse rounded-xl bg-surface" />
      <div className="h-16 animate-pulse rounded-xl bg-surface" />
    </div>
  );
}
