"use client";

import { useState } from "react";
import { Dashboard } from "@/components/dashboard";
import { DashboardLock } from "@/components/dashboard-lock";
import { useStats } from "@/hooks/use-dashboard";
import { RequestError, type Range } from "@/lib/api";

export default function DashboardPage() {
    const [range, setRange] = useState<Range>("24h");
    const { data: stats, error } = useStats(range);

    if (error instanceof RequestError && error.status === 401) return <DashboardLock />;
    if (!stats) {
        return (
            <p className="p-6 pl-14 text-muted md:pl-6">
                {error ? "The dashboard could not be loaded." : "Loading dashboard..."}
            </p>
        );
    }

    return (
        <div className="h-full overflow-y-auto">
            <Dashboard stats={stats} range={range} onRangeChange={setRange} />
        </div>
    );
}