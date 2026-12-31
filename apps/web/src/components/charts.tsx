"use client";

import {
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import type { Stats } from "@/lib/api";
import { formatSeconds, formatTime } from "@/lib/format";

type Props = Pick<Stats, "buckets" | "bucketMinutes">;

const AXIS = { stroke: "var(--border)", tick: { fill: "var(--muted)", fontSize: 12 }, tickLine: false };
const TOOLTIP = {
    contentStyle: {
        background: "var(--background)",
        border: "1px solid var(--border)",
        borderRadius: 4,
        fontSize: 13,
    },
    itemStyle: { color: "var(--foreground)" },
};

const timeLabel = (bucketMinutes: number) => (time: unknown) =>
    formatTime(String(time), bucketMinutes > 60);

export function LatencyChart({ buckets, bucketMinutes }: Props) {
    const label = timeLabel(bucketMinutes);

    return (
        <ResponsiveContainer width="100%" height={240}>
            <LineChart data={buckets} margin={{ left: -8, right: 8, top: 4 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis {...AXIS} dataKey="time" tickFormatter={label} minTickGap={40} />
                <YAxis {...AXIS} axisLine={false} tickFormatter={formatSeconds} />
                <Tooltip {...TOOLTIP} labelFormatter={label} formatter={(value) => formatSeconds(Number(value))} />
                <Legend
                    verticalAlign="top"
                    align="right"
                    height={28}
                    formatter={(name) => <span className="text-sm text-muted">{name}</span>}
                />
                <Line dataKey="p50" name="p50 (typical)" stroke="var(--chart-strong)" strokeWidth={2} dot={{ r: 3, fill: "var(--chart-strong)" }} isAnimationActive={false} />
                <Line dataKey="p95" name="p95 (slow)" stroke="var(--chart-soft)" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3, fill: "var(--chart-soft)", strokeDasharray: "" }} isAnimationActive={false} />
            </LineChart>
        </ResponsiveContainer>
    );
}

type CountChartProps = Props & { field: "calls" | "errors"; name: string; color: string };

export function CountChart({ buckets, bucketMinutes, field, name, color }: CountChartProps) {
    const label = timeLabel(bucketMinutes);

    return (
        <ResponsiveContainer width="100%" height={180}>
            <BarChart data={buckets} margin={{ left: -20, right: 8, top: 4 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis {...AXIS} dataKey="time" tickFormatter={label} minTickGap={40} />
                <YAxis {...AXIS} axisLine={false} allowDecimals={false} />
                <Tooltip {...TOOLTIP} labelFormatter={label} cursor={{ fill: "var(--selected)", opacity: 0.4 }} />
                <Bar dataKey={field} name={name} fill={color} radius={[3, 3, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            </BarChart>
        </ResponsiveContainer>
    );
}