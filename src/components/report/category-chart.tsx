"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategoryScore } from "@/lib/audit/types";
import { scoreColor } from "@/lib/score";

/**
 * Horizontal bars, one per category, colored by status band (good / warn /
 * bad). Every bar carries its value label, so color is never the only
 * encoding.
 */
export function CategoryChart({ scores }: { scores: CategoryScore[] }) {
  const data = scores
    .filter((s) => s.score !== null)
    .map((s) => ({ name: s.label, score: s.score as number }));

  return (
    <div className="h-[300px] w-full" role="img" aria-label="Category scores chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 36, bottom: 0, left: 8 }}
        >
          <CartesianGrid
            horizontal={false}
            stroke="var(--border)"
            strokeDasharray="0"
          />
          <XAxis
            type="number"
            domain={[0, 100]}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={120}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--foreground)", fontSize: 12 }}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            contentStyle={{
              borderRadius: 8,
              border: "1px solid var(--border)",
              background: "var(--card)",
              fontSize: 12,
            }}
            formatter={(value) => [`${value}/100`, "Score"]}
          />
          <Bar
            dataKey="score"
            barSize={14}
            radius={[0, 4, 4, 0]}
            isAnimationActive={false}
            label={{
              position: "right",
              fill: "var(--foreground)",
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={scoreColor(entry.score)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
