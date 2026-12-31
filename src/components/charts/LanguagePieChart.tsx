"use client";
import React from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

export interface LanguageSlice {
  name: string;
  value: number;
  color: string;
  stars: number;
}

// Defined at module level so React keeps one component type across renders.
const CustomPieTooltip: React.FC<any> = ({ active, payload, total }) => {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    const percentage = ((item.value / total) * 100).toFixed(1);

    return (
      <div className="bg-white dark:bg-black px-4 py-3 rounded-lg border border-gray-200 dark:border-gray-600 shadow-lg">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
          <span className="font-medium text-gray-900 dark:text-white">{item.name}</span>
        </div>
        <div className="space-y-1">
          <div className="text-lg font-bold text-gray-900 dark:text-white">{percentage}%</div>
          <div className="text-sm text-gray-600 dark:text-gray-400">{item.value} repositories</div>
          <div className="text-sm text-yellow-600 dark:text-yellow-400">{item.stars} stars</div>
        </div>
      </div>
    );
  }
  return null;
};

export default function LanguagePieChart({ data, total }: { data: LanguageSlice[]; total: number }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={50}
          outerRadius={90}
          paddingAngle={2}
        >
          {data.map((entry) => (
            <Cell
              key={entry.name}
              fill={entry.color}
              className="transition-all duration-300 hover:opacity-80 cursor-pointer"
            />
          ))}
        </Pie>
        <Tooltip content={<CustomPieTooltip total={total} />} />
      </PieChart>
    </ResponsiveContainer>
  );
}
