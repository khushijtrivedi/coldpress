"use client";

import type { ReactNode } from "react";
import type { Range, Stats } from "@/lib/api";
import { formatCount, formatSeconds, formatTime } from "@/lib/format";
import { CountChart, LatencyChart } from "./charts";

const RANGES: Range[] = ["1h", "24h", "7d"];
const SLOTS: Record<Range, string> = { "1h": "5 minutes", "24h": "hour", "7d": "6 hours" };
const COLUMNS = ["Time", "App", "Model", "Tokens", "Latency", "Status"];

const STATUS_STYLES = {
    success: "text-accent dark:text-chart-soft",
    error: "text-danger",
    cancelled: "text-muted",
};

type Props = { stats: Stats; range: Range; onRangeChange: (range: Range) => void };

export function Dashboard({ stats, range, onRangeChange }: Props) {
    const { summary, buckets, bucketMinutes, recent } = stats;

    return (
        <div className="mx-auto max-w-6xl space-y-4 p-6">
            <header className="flex items-center justify-between pl-10 md:pl-0">
                <h1 className="font-serif text-4xl">Dashboard</h1>
                <div role="group" aria-label="Time range" className="flex rounded border border-border p-0.5">
                    {RANGES.map((item) => (
                        <button
                            key={item}
                            type="button"
                            aria-pressed={item === range}
                            onClick={() => onRangeChange(item)}
                            className="rounded px-3 py-1.5 text-sm aria-pressed:bg-accent aria-pressed:text-on-accent"
                        >
                            {item}
                        </button>
                    ))}
                </div>
            </header>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label="Total calls" value={formatCount(summary.calls)} />
                <StatCard
                    label="Average latency"
                    value={summary.averageLatencyMs === null ? "-" : formatSeconds(summary.averageLatencyMs)}
                />
                <StatCard label="Error rate" value={`${(summary.errorRate * 100).toFixed(1)}%`} />
                <StatCard label="Tokens" value={formatCount(summary.tokens)} />
            </div>

            <Panel title="Latency">
                <LatencyChart buckets={buckets} bucketMinutes={bucketMinutes} />
            </Panel>

            <div className="grid gap-4 lg:grid-cols-2">
                <Panel title="Throughput" note={`Calls every ${SLOTS[range]}`}>
                    <CountChart buckets={buckets} bucketMinutes={bucketMinutes} field="calls" name="Calls" color="var(--chart-strong)" />
                </Panel>
                <Panel title="Errors" note={`Failed calls every ${SLOTS[range]}`}>
                    <CountChart buckets={buckets} bucketMinutes={bucketMinutes} field="errors" name="Errors" color="var(--danger)" />
                </Panel>
            </div>

            <Panel title="Recent calls">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="font-mono text-xs text-muted uppercase">
                            <tr>
                                {COLUMNS.map((column) => (
                                    <th key={column} className="py-2 pr-4 font-normal">
                                        {column}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {recent.map((call) => (
                                <tr key={call.id} className="border-t border-border">
                                    <td className="py-2.5 pr-4">{formatTime(call.startedAt, true)}</td>
                                    <td className="pr-4">{call.app}</td>
                                    <td className="pr-4">{call.model}</td>
                                    <td className="pr-4">
                                        {call.inputTokens ?? "-"} in / {call.outputTokens ?? "-"} out
                                    </td>
                                    <td className="pr-4">{formatSeconds(call.latencyMs)}</td>
                                    <td className={`capitalize ${STATUS_STYLES[call.status]}`}>
                                        {call.status}
                                        {call.errorType && <span className="normal-case"> ({call.errorType})</span>}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {recent.length === 0 && <p className="py-4 text-sm text-muted">No calls yet.</p>}
                </div>
            </Panel>
        </div>
    );
}

function StatCard({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded border border-border p-4">
            <p className="font-mono text-xs text-muted uppercase">{label}</p>
            <p className="mt-1 font-serif text-3xl">{value}</p>
        </div>
    );
}

function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
    return (
        <section className="rounded border border-border p-4">
            <h2 className="font-serif text-xl">{title}</h2>
            {note && <p className="text-sm text-muted">{note}</p>}
            <div className="mt-2">{children}</div>
        </section>
    );
}