import { memo } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Message } from "@/lib/api";

const NOTES = {
    cancelled: "You stopped this reply.",
    failed: "The AI could not finish this reply. Please try again in a bit.",
};

export const MessageItem = memo(function MessageItem({ role, content, status }: Message) {
    if (role === "user") {
        return (
            <p className="ml-auto w-fit max-w-[85%] rounded bg-selected px-4 py-2.5 whitespace-pre-wrap break-words">
                {content}
            </p>
        );
    }

    return (
        <div>
            <div className="prose prose-reply max-w-none break-words prose-headings:font-serif">
                <Markdown remarkPlugins={[remarkGfm]}>{content}</Markdown>
            </div>
            {status === "streaming" && (
                <span aria-label="Writing" className="mt-2 inline-block h-5 w-0.5 animate-pulse bg-foreground" />
            )}
            {(status === "cancelled" || status === "failed") && (
                <p className={`mt-2 text-sm ${status === "failed" ? "text-danger" : "text-muted"}`}>
                    {NOTES[status]}
                </p>
            )}
        </div>
    );
});