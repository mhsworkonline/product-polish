"use client";

import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts";
import { scoreColor, scoreGrade } from "@/lib/score";

/** Hero score: radial gauge with the number as the headline. */
export function ScoreGauge({ score }: { score: number }) {
  const color = scoreColor(score);
  return (
    <div className="relative size-44" role="img" aria-label={`Overall score ${score} out of 100`}>
      <RadialBarChart
        width={176}
        height={176}
        cx="50%"
        cy="50%"
        innerRadius="80%"
        outerRadius="100%"
        barSize={10}
        data={[{ value: score }]}
        startAngle={90}
        endAngle={-270}
      >
        <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
        <RadialBar
          dataKey="value"
          cornerRadius={6}
          fill={color}
          background={{ fill: "var(--border)" }}
          isAnimationActive={false}
        />
      </RadialBarChart>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-semibold tabular-nums" style={{ color }}>
          {score}
        </span>
        <span className="text-xs font-medium text-muted-foreground">
          Grade {scoreGrade(score)}
        </span>
      </div>
    </div>
  );
}
