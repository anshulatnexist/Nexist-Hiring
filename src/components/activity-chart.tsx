"use client";

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export function ActivityChart({ data }: { data: { day: string; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="fillActivity" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--brand-500)" stopOpacity={0.35} />
            <stop offset="95%" stopColor="var(--brand-500)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eceefa" />
        <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#6b7089" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: "#6b7089" }} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip
          contentStyle={{ borderRadius: 10, border: "1px solid #e4e5f1", fontSize: 12 }}
        />
        <Area type="monotone" dataKey="count" stroke="var(--brand-500)" fill="url(#fillActivity)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
