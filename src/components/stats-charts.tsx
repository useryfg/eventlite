"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface TrendPoint {
  date: string;
  count: number;
}

export interface SourceSlice {
  name: string;
  value: number;
}

const AXIS = "#94a3b8";
const GRID = "#e2e8f0";
const COLORS = ["#125a49", "#288b70", "#4ea98d", "#84c8b0", "#f0b35a", "#cbd5e1"];

const tooltipStyle = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  fontSize: 12,
  boxShadow: "0 12px 30px -14px rgba(15,23,42,0.25)",
};

export function TrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <defs>
            <linearGradient id="et-trend" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#288b70" />
              <stop offset="100%" stopColor="#84c8b0" />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            stroke={AXIS}
            fontSize={11}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            stroke={AXIS}
            fontSize={11}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            width={40}
          />
          <Tooltip
            cursor={{ fill: "rgba(40,139,112,0.08)" }}
            contentStyle={tooltipStyle}
            labelStyle={{ color: "#64748b" }}
            itemStyle={{ color: "#0f172a" }}
          />
          <Bar
            dataKey="count"
            name="报名"
            fill="url(#et-trend)"
            radius={[6, 6, 0, 0]}
            maxBarSize={26}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SourceChart({ data }: { data: SourceSlice[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center text-center">
        <p className="text-sm text-slate-500">还没有访问记录</p>
        <p className="mt-1 text-xs text-slate-400">
          把活动公开链接分享出去，就能看到来源统计
        </p>
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="46%"
            outerRadius={78}
            innerRadius={48}
            paddingAngle={2}
            stroke="#ffffff"
            strokeWidth={2}
          >
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: "#0f172a" }} />
          <Legend
            verticalAlign="bottom"
            height={32}
            iconType="circle"
            iconSize={8}
            formatter={(value) => (
              <span style={{ color: "#64748b", fontSize: 12 }}>{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
