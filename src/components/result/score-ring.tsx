"use client";

import { PolarAngleAxis, RadialBar, RadialBarChart, ResponsiveContainer } from "recharts";
import { formatRate } from "@/lib/utils";

/** 正答率の円形プログレスチャート（中央に正答率） */
export function ScoreRing({ rate, correct, total }: { rate: number; correct: number; total: number }) {
  const data = [{ name: "正答率", value: rate }];
  return (
    <figure
      className="relative aspect-square w-[148px] shrink-0 sm:w-[176px]"
      aria-label={`正答率 ${formatRate(rate)}%（${total}問中${correct}問正解）`}
      role="img"
    >
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart data={data} innerRadius="84%" outerRadius="100%" startAngle={90} endAngle={-270} barSize={12}>
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} axisLine={false} />
          <RadialBar
            dataKey="value"
            cornerRadius={6}
            fill="var(--color-teal)"
            background={{ fill: "#e8ecf0" }}
            isAnimationActive
            animationDuration={700}
          />
        </RadialBarChart>
      </ResponsiveContainer>
      <figcaption aria-hidden className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-num leading-none text-navy">
          <span className="text-[40px] font-bold sm:text-5xl">{formatRate(rate)}</span>
          <span className="text-xl font-bold sm:text-2xl">%</span>
        </span>
        <span className="mt-1.5 text-xs font-medium text-navy sm:text-sm">正答率</span>
      </figcaption>
    </figure>
  );
}
