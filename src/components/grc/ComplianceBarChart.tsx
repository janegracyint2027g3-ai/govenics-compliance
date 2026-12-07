// src/components/grc/ComplianceBarChart.tsx
// Recharts bar chart for department/regulation compliance scores
import React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ResponsiveContainer } from "recharts";

interface BarDataPoint {
  name: string;
  score: number;
}

interface ComplianceBarChartProps {
  data: BarDataPoint[];
  title?: string;
  xLabel?: string;
  yLabel?: string;
}

function getBarColor(score: number): string {
  if (score >= 80) return "#10b981";
  if (score >= 60) return "#f59e0b";
  if (score >= 40) return "#f97316";
  return "#ef4444";
}

export const ComplianceBarChart: React.FC<ComplianceBarChartProps> = ({ data, title }) => {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 bg-gray-50 rounded-xl border border-gray-200">
        <span className="text-gray-400 text-sm">No data available</span>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      {title && <h3 className="text-sm font-semibold text-gray-700 mb-4">{title}</h3>}
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 4, right: 10, left: -10, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6b7280" }} angle={-25} textAnchor="end" interval={0} />
          <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} domain={[0, 100]} unit="%" />
          <Tooltip formatter={(val: any) => [`${val ?? 0}%`, "Compliance"]} />
          <Bar dataKey="score" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => (
              <Cell key={index} fill={getBarColor(entry.score)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

