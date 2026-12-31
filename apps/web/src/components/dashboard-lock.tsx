"use client";

import { Lock } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useUnlockDashboard } from "@/hooks/use-dashboard";
import { RequestError } from "@/lib/api";
import { sampleStats } from "@/lib/sample-stats";
import { Dashboard } from "./dashboard";

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
const REQUEST_LINK = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Coldpress dashboard access")}`;

export function DashboardLock() {
    const [code, setCode] = useState("");
    const unlock = useUnlockDashboard();
    const isWrongCode = unlock.error instanceof RequestError && unlock.error.status === 401;

    function submit(event: FormEvent) {
        event.preventDefault();
        unlock.mutate(code.trim());
    }

    return (
        <div className="relative h-full overflow-hidden">
            <div inert aria-hidden className="opacity-40 blur-md select-none">
                <Dashboard stats={sampleStats} range="24h" onRangeChange={() => { }} />
            </div>

            <div className="absolute inset-0 flex items-center justify-center p-4">
                <form
                    onSubmit={submit}
                    className="w-full max-w-sm rounded border border-border bg-background p-8 text-center"
                >
                    <Lock className="mx-auto size-6 text-accent dark:text-chart-soft" />
                    <h1 className="mt-4 font-serif text-2xl">This dashboard is private</h1>
                    <p className="mt-2 text-sm text-muted">
                        It shows live logs from the app. Enter your access code to view it.
                    </p>
                    <input
                        type="password"
                        value={code}
                        onChange={(event) => setCode(event.target.value)}
                        placeholder="Access code"
                        aria-label="Access code"
                        autoComplete="off"
                        required
                        className="mt-5 w-full rounded border border-border bg-transparent px-3 py-2 outline-none focus:border-accent"
                    />
                    {unlock.error && (
                        <p role="alert" className="mt-2 text-sm text-danger">
                            {isWrongCode ? "That code is not right." : "Something went wrong. Please try again."}
                        </p>
                    )}
                    <button
                        type="submit"
                        disabled={unlock.isPending}
                        className="mt-3 w-full rounded bg-accent py-2 text-sm font-medium text-on-accent hover:opacity-90 disabled:opacity-50"
                    >
                        View dashboard
                    </button>
                    {CONTACT_EMAIL && (
                        <p className="mt-4 text-sm text-muted">
                            Don&apos;t have a code?{" "}
                            <a href={REQUEST_LINK} className="text-foreground underline">
                                Request access
                            </a>
                        </p>
                    )}
                </form>
            </div>
        </div>
    );
}