import { cn } from "@/lib/utils";

interface ProgressProps {
  /** 0〜100 */
  value: number;
  className?: string;
  barClassName?: string;
  label?: string;
}

export function Progress({ value, className, barClassName, label }: ProgressProps) {
  const v = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v)}
      aria-label={label}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-line", className)}
    >
      <div
        className={cn("h-full rounded-full bg-teal transition-[width] duration-300 ease-out", barClassName)}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}
