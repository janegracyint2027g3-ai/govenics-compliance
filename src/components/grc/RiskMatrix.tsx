// src/components/grc/RiskMatrix.tsx
// 5×5 Risk heatmap visualization (SVG/CSS based, no external chart library needed)
import React from "react";

interface HeatmapCell {
  likelihood: number;
  impact: number;
  level: string;
  color: string;
  risks: number;
}

interface RiskMatrixProps {
  heatmap?: HeatmapCell[][];
  onCellClick?: (cell: HeatmapCell) => void;
}

const CELL_COLORS: Record<string, string> = {
  green: "bg-emerald-500",
  yellow: "bg-yellow-400",
  orange: "bg-orange-500",
  red: "bg-red-600",
};

const LABEL_COLORS: Record<string, string> = {
  green: "text-emerald-800",
  yellow: "text-yellow-800",
  orange: "text-orange-800",
  red: "text-red-100",
};

function getColor(likelihood: number, impact: number): string {
  const score = likelihood * impact;
  if (score <= 4) return "green";
  if (score <= 9) return "yellow";
  if (score <= 16) return "orange";
  return "red";
}

export const RiskMatrix: React.FC<RiskMatrixProps> = ({ heatmap, onCellClick }) => {
  const impactLabels = ["Negligible", "Minor", "Moderate", "Major", "Catastrophic"];
  const likelihoodLabels = ["Rare", "Unlikely", "Possible", "Likely", "Almost Certain"];

  return (
    <div className="overflow-auto">
      <div className="text-center text-xs font-semibold text-gray-500 mb-2 tracking-wider uppercase">Impact →</div>
      <div className="flex gap-1 items-start">
        <div className="flex flex-col-reverse gap-1 items-center pt-6">
          <div className="text-xs font-semibold text-gray-500 tracking-wider [writing-mode:vertical-rl] rotate-180 uppercase h-16">Likelihood ↑</div>
        </div>
        <div className="flex flex-col-reverse gap-1">
          {/* Y axis labels + rows */}
          {[1, 2, 3, 4, 5].map((likelihood) => (
            <div key={likelihood} className="flex gap-1 items-center">
              <div className="w-20 text-xs text-gray-500 text-right pr-2 leading-tight">
                {likelihoodLabels[likelihood - 1]}
                <span className="block text-gray-400">({likelihood})</span>
              </div>
              {[1, 2, 3, 4, 5].map((impact) => {
                const cell = heatmap?.[likelihood - 1]?.[impact - 1];
                const color = cell?.color || getColor(likelihood, impact);
                const risksCount = cell?.risks || 0;
                return (
                  <div
                    key={impact}
                    className={`${CELL_COLORS[color]} ${LABEL_COLORS[color]} w-14 h-14 rounded flex flex-col items-center justify-center cursor-pointer hover:opacity-80 transition-opacity`}
                    onClick={() => cell && onCellClick?.(cell)}
                    title={`L${likelihood} × I${impact} = ${likelihood * impact} (${cell?.level || ""})\n${risksCount} risk(s)`}
                  >
                    <span className="text-xs font-bold">{likelihood * impact}</span>
                    {risksCount > 0 && (
                      <span className="text-xs bg-white/30 rounded-full px-1.5 mt-0.5">{risksCount}</span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
          {/* X axis labels */}
          <div className="flex gap-1 ml-[88px]">
            {impactLabels.map((label, i) => (
              <div key={i} className="w-14 text-center text-xs text-gray-500 leading-tight">
                {label}<span className="block text-gray-400">({i + 1})</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* Legend */}
      <div className="flex gap-4 mt-4 justify-center flex-wrap">
        {[{ color: "green", label: "Low (1–4)" }, { color: "yellow", label: "Medium (5–9)" }, { color: "orange", label: "High (10–16)" }, { color: "red", label: "Critical (17–25)" }].map(({ color, label }) => (
          <div key={color} className="flex items-center gap-1.5">
            <div className={`${CELL_COLORS[color]} w-4 h-4 rounded`} />
            <span className="text-xs text-gray-600">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

