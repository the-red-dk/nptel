"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export function Chart({ data, xKey, yKey = "count", color = "#171717" }: {
  data: Record<string, string | number>[];
  xKey: string;
  yKey?: string;
  color?: string;
}) {
  return <div className="h-56 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 5, right: 5, left: -18, bottom: 5 }}>
        <CartesianGrid vertical={false} stroke="#e7e5e4" />
        <XAxis dataKey={xKey} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={yKey !== "count"} />
        <Tooltip contentStyle={{ border: "2px solid #171717", borderRadius: 12 }} />
        <Bar dataKey={yKey} fill={color} radius={[5, 5, 0, 0]} maxBarSize={48} />
      </BarChart>
    </ResponsiveContainer>
  </div>;
}
