import { instrumentFetch } from "./instrument";
import { createSender } from "./sender";
export { withContext } from "./context";

type Options = {
    /** Name of the app sending the logs, like "chatbot". */
    app: string;
    /** Where to send the logs. Logging stays off if this or the key is missing. */
    url?: string;
    apiKey?: string;
};

export function init({ app, url, apiKey }: Options) {
    if (!url || !apiKey) {
        console.warn("Coldpress is off: url or apiKey is missing");
        return;
    }

    const sender = createSender({ url, apiKey });
    instrumentFetch((log) => sender.add({ app, ...log }));
}