"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { MODELS, type ModelName } from "@/lib/api";

type Props = {
    isReplying: boolean;
    disabled: boolean;
    onSend: (message: string, model: ModelName) => void;
    onStop: () => void;
};

const BUTTON = "rounded bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90";

export function MessageBox({ isReplying, disabled, onSend, onStop }: Props) {
    const [text, setText] = useState("");
    const [model, setModel] = useState<ModelName>("gemini");
    const canSend = !isReplying && !disabled && text.trim() !== "";

    function submit(event: FormEvent) {
        event.preventDefault();
        if (!canSend) return;
        onSend(text.trim(), model);
        setText("");
    }

    function sendOnEnter(event: KeyboardEvent) {
        // While typing Hindi or Japanese, Enter picks a word instead of sending.
        if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
        submit(event);
    }

    return (
        <form
            onSubmit={submit}
            className="flex items-end gap-2 rounded border border-border bg-background p-2 focus-within:border-accent"
        >
            <select
                value={model}
                onChange={(event) => setModel(event.target.value as ModelName)}
                aria-label="Model"
                className="h-9 max-w-36 rounded border border-border bg-background px-2 text-sm sm:max-w-none"
            >
                {Object.entries(MODELS).map(([id, label]) => (
                    <option key={id} value={id}>
                        {label}
                    </option>
                ))}
            </select>
            <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={sendOnEnter}
                placeholder="Type your message..."
                aria-label="Message"
                maxLength={4000}
                rows={1}
                className="field-sizing-content max-h-48 flex-1 resize-none bg-transparent px-2 py-1.5 outline-none placeholder:text-muted"
            />
            {isReplying ? (
                <button type="button" onClick={onStop} className={BUTTON}>
                    Stop
                </button>
            ) : (
                <button type="submit" disabled={!canSend} className={`${BUTTON} disabled:opacity-40`}>
                    Send
                </button>
            )}
        </form>
    );
}