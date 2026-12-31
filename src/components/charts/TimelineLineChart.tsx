"use client";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { tooltipStyle } from "./tooltipStyle";

export default function TimelineLineChart({ data }: { data: { year: string; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
        <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#6B7280" }} stroke="#6B7280" />
        <YAxis tick={{ fontSize: 12, fill: "#6B7280" }} stroke="#6B7280" />
        <Tooltip contentStyle={tooltipStyle} />
        <Line
          type="monotone"
          dataKey="count"
          stroke="#3b82f6"
          strokeWidth={3}
          dot={{ fill: "#3b82f6", strokeWidth: 2, r: 6 }}
          activeDot={{ r: 8, stroke: "#3b82f6", strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
