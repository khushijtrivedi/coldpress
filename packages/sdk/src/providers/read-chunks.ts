/** A streamed reply comes as many "data: {...}" lines, a normal one as a single JSON. */
export function readChunks<T>(body: string): T[] {
    if (body.trimStart().startsWith("{")) return [JSON.parse(body)];

    return body
        .split("\n")
        .filter((line) => /^data: ?\{/.test(line))
        .map((line) => JSON.parse(line.slice(5)));
}