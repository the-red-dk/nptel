"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export function Chart({ data, xKey, yKey = "count", color = "var(--chart-bar)" }: {
  data: Record<string, string | number>[];
  xKey: string;
  yKey?: string;
  color?: string;
}) {
  return <div className="h-56 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 5, right: 5, left: -18, bottom: 5 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "var(--chart-text)" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: "var(--chart-text)" }} axisLine={false} tickLine={false} allowDecimals={yKey !== "count"} />
        <Tooltip contentStyle={{ border: "2px solid var(--chart-text)", borderRadius: 12, background: "var(--chart-tooltip)", color: "var(--chart-text)" }} />
        <Bar dataKey={yKey} fill={color} radius={[5, 5, 0, 0]} maxBarSize={48} />
      </BarChart>
    </ResponsiveContainer>
  </div>;
}
