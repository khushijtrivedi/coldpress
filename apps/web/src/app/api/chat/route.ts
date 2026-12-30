import { streamGemini } from "@/server/llm/gemini";

export async function POST(request: Request) {
    const { message } = await request.json();

    if (typeof message !== "string" || !message.trim()) {
        return Response.json({ error: "Message is required" }, { status: 400 });
    }

    const reply = streamGemini([{ role: "user", content: message }], request.signal);
    const encoder = new TextEncoder();

    const body = new ReadableStream({
        async pull(controller) {
            const { value, done } = await reply.next();
            if (done) controller.close();
            else controller.enqueue(encoder.encode(value));
        },
    });

    return new Response(body, {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
}