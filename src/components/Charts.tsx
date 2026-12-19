import {
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import { npr } from "../lib/domain";
export function RevenueChart({
  data,
}: {
  data: { day: string; revenue: number; orders: number }[];
}) {
  return (
    <div className="chart-container">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 9, left: -12, bottom: 0 }}
        >
          <defs>
            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#659b73" stopOpacity={0.46} />
              <stop offset="100%" stopColor="#659b73" stopOpacity={0.015} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="4 5"
            stroke="var(--edge)"
            vertical={false}
          />
          <XAxis
            dataKey="day"
            tick={{ fill: "var(--sub)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={16}
          />
          <YAxis
            tick={{ fill: "var(--sub)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) =>
              v >= 1000 ? (v / 1000).toFixed(0) + "k" : String(v)
            }
          />
          <Tooltip
            contentStyle={{
              background: "var(--card)",
              border: "1px solid var(--edge)",
              borderRadius: 10,
              color: "var(--ink)",
              boxShadow: "0 12px 30px #0008",
            }}
            formatter={(v) => [npr(Number(v)), "Revenue"]}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="var(--accent)"
            strokeWidth={2.7}
            fill="url(#revenueGradient)"
            activeDot={{
              r: 5,
              fill: "#a6bdff",
              stroke: "#12213d",
              strokeWidth: 2,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
export function TopProductsChart({
  data,
}: {
  data: { name: string; units: number }[];
}) {
  return (
    <div className="chart-container product-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          layout="vertical"
          data={data}
          margin={{ top: 3, right: 12, left: 12, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="4 5"
            stroke="var(--edge)"
            horizontal={false}
          />
          <XAxis
            type="number"
            tick={{ fill: "var(--sub)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            dataKey="name"
            type="category"
            width={105}
            tick={{ fill: "#b3bfd1", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: "var(--card)",
              border: "1px solid var(--edge)",
              borderRadius: 10,
              color: "var(--ink)",
            }}
            formatter={(v) => [v, "Units sold"]}
          />
          <Bar dataKey="units" radius={[0, 7, 7, 0]} barSize={17}>
            {data.map((_, i) => (
              <Cell
                key={i}
                fill={
                  ["#6e79ff", "#617ce5", "#4babc9", "#7a78c9", "#536e9b"][i % 5]
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
const categoryColors = [
  "#777cff",
  "#48cfe7",
  "#a088fd",
  "#48d5a8",
  "#ffb672",
  "#7186b1",
  "#b37fce",
];
export function CategoryDonut({
  data,
}: {
  data: { name: string; value: number }[];
}) {
  const total = data.reduce((n, x) => n + x.value, 0);
  return (
    <div className="category-body">
      <div className="donut-wrap">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="70%"
              outerRadius="90%"
              stroke="none"
              paddingAngle={3}
            >
              {data.map((_, i) => (
                <Cell
                  key={i}
                  fill={categoryColors[i % categoryColors.length]}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: "var(--card)",
                border: "1px solid var(--edge)",
                borderRadius: 10,
                color: "var(--ink)",
              }}
              formatter={(v) => npr(Number(v))}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <strong>{data.length}</strong>
          <span>categories</span>
        </div>
      </div>
      <div className="category-legend">
        {data.map((d, i) => (
          <div key={d.name}>
            <span
              className="legend-dot"
              style={{ background: categoryColors[i % categoryColors.length] }}
            />
            <span>{d.name}</span>
            <strong>{total ? Math.round((d.value / total) * 100) : 0}%</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
