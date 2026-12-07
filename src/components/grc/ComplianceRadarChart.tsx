// src/components/grc/ComplianceRadarChart.tsx
// Recharts-based radar chart for compliance score by regulation/department
import React from "react";
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip, Legend, ResponsiveContainer } from "recharts";

interface RadarDataPoint {
  subject: string;
  score: number;
  fullMark?: number;
}

interface ComplianceRadarChartProps {
  data: RadarDataPoint[];
  title?: string;
}

export const ComplianceRadarChart: React.FC<ComplianceRadarChartProps> = ({ data, title }) => {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-50 rounded-xl border border-gray-200">
        <span className="text-gray-400 text-sm">No data available for radar chart</span>
      </div>
    );
  }

  const chartData = data.map(d => ({ ...d, fullMark: d.fullMark ?? 100 }));

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      {title && <h3 className="text-sm font-semibold text-gray-700 mb-4">{title}</h3>}
      <ResponsiveContainer width="100%" height={300}>
        <RadarChart data={chartData}>
          <PolarGrid stroke="#e5e7eb" />
          <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: "#6b7280" }} />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10, fill: "#9ca3af" }} />
          <Radar name="Compliance %" dataKey="score" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.25} strokeWidth={2} />
          <Tooltip formatter={(val: any) => [`${val ?? 0}%`, "Compliance"]} />
          <Legend />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

