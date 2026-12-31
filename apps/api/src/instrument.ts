import { init } from "@coldpress/sdk";

init({
    app: "chatbot",
    url: process.env.COLDPRESS_URL,
    apiKey: process.env.COLDPRESS_API_KEY,
});