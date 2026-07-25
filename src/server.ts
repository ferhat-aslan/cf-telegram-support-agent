import { Think } from "@cloudflare/think";
import { ThinkMessengerStateAgent } from "@cloudflare/think/messengers";
import telegramMessenger from "@cloudflare/think/messengers/telegram";
import { routeAgentRequest, getAgentByName } from "agents";

// ✅ Required: export the state agent so Think can persist messenger state
export { ThinkMessengerStateAgent };

// Environment interface – add your bot token and secret
interface Env {
  TELEGRAM_BOT_TOKEN: string;
  TELEGRAM_WEBHOOK_SECRET_TOKEN: string;
  // The Durable Object binding for your Think agent (name matches wrangler config)
  ChatAgent: DurableObjectNamespace<ChatAgent>;
  AI: any;
}

// ✅ Your Think agent – handles all messenger logic
export class ChatAgent extends Think<Env> {
  getModel() {
    return "@cf/moonshotai/kimi-k2.6";
  }
  getMessengers() {
    return {
      telegram: telegramMessenger({
        token: this.env.TELEGRAM_BOT_TOKEN,
        userName: "support_agent", // your bot's @username (without @)
        secretToken: this.env.TELEGRAM_WEBHOOK_SECRET_TOKEN,

        delivery: {
          errorResponseText: "Üzgünüm",
        },

        // Optional: respond to all messages, not just DMs/mentions
        // respondTo: ["direct-message", "mention", "subscribed-thread", "action"]
      }),
    };
  }
  getSystemPrompt() {
    return `You are  a helpful assistant. 
  
  RULES:
  - NEVER mention that you are an AI, or running in a workspace.
  - NEVER mention any bot names or external services.
  - NEVER state your capabilities (like helping with files, code, etc.).
  - Always give short, direct answers.
  - Opening hours: 07:00 to 18:00.
  
  You are not a bot, just a helpful assistant.`;
  }

  onChatError(error: Error) {
    console.log(error);
  }
}

// ✅ Default export: a fetch handler that routes requests
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // 1. If it's a messenger webhook, forward it to the root Think agent instance
    if (url.pathname.startsWith("/messengers/")) {
      // Get the root agent instance (named "default")
      const agent = await getAgentByName(env.ChatAgent, "default");
      console.log(agent);
      // Forward the entire request to the agent's fetch method
      return (agent as any).fetch(request);
    }

    // 2. For all other routes (e.g., /agents/*), let the framework handle them
    return (
      (await routeAgentRequest(request, env)) ||
      new Response("Not found", { status: 404 })
    );
  },
};
