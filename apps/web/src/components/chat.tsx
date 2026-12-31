"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useChat } from "@/hooks/use-chat";
import { MessageBox } from "./message-box";
import { MessageItem } from "./message-item";
import { useEffect, useRef, useState } from "react";
import { useCancelConversation, useConversation, useConversations } from "@/hooks/use-conversations";

export function Chat() {
    const router = useRouter();
    const conversationId = useSearchParams().get("chat");
    const { data: chat, isLoading, isError } = useConversation(conversationId);
    const cancel = useCancelConversation();
    const { isPending: isWaking } = useConversations();
    const [isSlow, setIsSlow] = useState(false);
    const { send, stop, pending, isReplying, error } = useChat({
        conversationId,
        onCreated: (id) => router.replace(`/?chat=${id}`),
    });

    const messages = chat?.messages ?? [];
    const bottom = useRef<HTMLDivElement>(null);
    const lastLength = messages.at(-1)?.content.length;
    useEffect(() => {
        bottom.current?.scrollIntoView({ block: "end" });
    }, [conversationId, messages.length, lastLength, pending]);

    useEffect(() => {
        const timer = setTimeout(() => setIsSlow(true), 3000);
        return () => clearTimeout(timer);
    }, []);

    function cancelChat(id: string) {
        stop();
        cancel.mutate(id);
    }

    return (
        <div className="flex h-full flex-col">
            <header className="flex h-16 shrink-0 items-center gap-4 border-b border-border pr-6 pl-14 md:pl-6">
                <h1 className="flex-1 truncate font-serif text-xl">{chat?.title ?? "New chat"}</h1>
                {chat?.status === "active" && (
                    <button
                        type="button"
                        onClick={() => cancelChat(chat.id)}
                        className="text-sm text-muted hover:text-foreground"
                    >
                        Cancel chat
                    </button>
                )}
            </header>

            <div className="flex-1 overflow-y-auto">
                <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
                    {isLoading && <p className="text-muted">Loading chat...</p>}
                    {isError && <p className="text-danger">This chat could not be opened.</p>}
                    {!conversationId && !pending && (
                        <p className="pt-24 text-center font-serif text-3xl">What would you like to ask?</p>
                    )}
                    {messages.map((message) => (
                        <MessageItem key={message.id} {...message} />
                    ))}
                    {pending && (
                        <>
                            <MessageItem id="question" role="user" content={pending} status="completed" />
                            <MessageItem id="reply" role="assistant" content="" status="streaming" />
                        </>
                    )}
                    <div ref={bottom} />
                </div>
            </div>

            <footer className="mx-auto w-full max-w-3xl space-y-2 px-4 pb-6">
                {error && <p className="text-sm text-danger">{error}</p>}
                {isWaking && isSlow && (
                    <p role="status" className="text-sm text-muted">
                        Waking up the free server. This can take about a minute.
                    </p>
                )}
                {chat?.status === "cancelled" && (
                    <p className="text-sm text-muted">
                        This chat is cancelled. Send a message to start it again.
                    </p>
                )}
                <MessageBox
                    isReplying={isReplying}
                    disabled={isWaking || isLoading || isError}
                    onSend={send}
                    onStop={stop}
                />
            </footer>
        </div>
    );
}