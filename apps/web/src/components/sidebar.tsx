"use client";

import { ChartNoAxesColumn, Menu, Moon, Plus, Sun, X } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useConversations } from "@/hooks/use-conversations";

export function Sidebar() {
    const pathname = usePathname();
    const selectedId = useSearchParams().get("chat");
    const { data: conversations, isPending, isError } = useConversations();
    const { resolvedTheme, setTheme } = useTheme();
    const [isOpen, setIsOpen] = useState(false);
    const close = () => setIsOpen(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                aria-label="Open menu"
                className="fixed top-3 left-3 z-10 p-2 md:hidden"
            >
                <Menu className="size-5" />
            </button>
            {isOpen && <div onClick={close} className="fixed inset-0 z-20 bg-black/40 md:hidden" />}

            <aside
                className={`fixed inset-y-0 left-0 z-30 flex w-72 shrink-0 flex-col border-r border-border bg-sidebar p-5 md:static md:visible md:translate-x-0 ${isOpen ? "visible translate-x-0" : "invisible -translate-x-full"
                    }`}
            >
                <div className="flex items-center justify-between">
                    <Link href="/" onClick={close} className="font-serif text-3xl">
                        Coldpress
                    </Link>
                    <button type="button" onClick={close} aria-label="Close menu" className="p-1 md:hidden">
                        <X className="size-5" />
                    </button>
                </div>

                <Link
                    href="/"
                    onClick={close}
                    className="mt-6 flex items-center justify-center gap-2 rounded bg-accent py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
                >
                    <Plus className="size-4" /> New chat
                </Link>

                <nav aria-label="Chats" className="mt-5 flex-1 overflow-y-auto border-t border-border pt-4">
                    {isPending && <p className="px-3 text-sm text-muted">Loading chats...</p>}
                    {isError && <p className="px-3 text-sm text-danger">Could not load your chats.</p>}
                    {conversations?.length === 0 && (
                        <p className="px-3 text-sm text-muted">Your chats will show up here.</p>
                    )}
                    {conversations?.map((chat) => (
                        <Link
                            key={chat.id}
                            href={`/?chat=${chat.id}`}
                            onClick={close}
                            aria-current={chat.id === selectedId ? "page" : undefined}
                            className="mb-1 flex items-center gap-2 rounded px-3 py-2.5 hover:bg-selected/50 aria-[current=page]:bg-selected"
                        >
                            <span className="flex-1 truncate font-serif">{chat.title}</span>
                            {chat.status === "cancelled" && (
                                <span className="rounded bg-selected px-1.5 py-0.5 text-xs text-muted">
                                    Cancelled
                                </span>
                            )}
                        </Link>
                    ))}
                </nav>

                <div className="space-y-1 border-t border-border pt-4">
                    <Link
                        href="/dashboard"
                        onClick={close}
                        aria-current={pathname === "/dashboard" ? "page" : undefined}
                        className="flex items-center gap-3 rounded px-3 py-2.5 hover:bg-selected/50 aria-[current=page]:bg-selected"
                    >
                        <ChartNoAxesColumn className="size-4" /> Dashboard
                    </Link>
                    <button
                        type="button"
                        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                        aria-label="Switch between light and dark theme"
                        className="flex w-full items-center gap-3 rounded px-3 py-2.5 hover:bg-selected/50"
                    >
                        <Sun className="size-4" />
                        Light
                        <span className="flex h-6 w-11 items-center rounded-full bg-accent p-0.5">
                            <span className="size-5 rounded-full bg-on-accent transition-transform dark:translate-x-5" />
                        </span>
                        Dark
                    </button>
                </div>
            </aside>
        </>
    );
}