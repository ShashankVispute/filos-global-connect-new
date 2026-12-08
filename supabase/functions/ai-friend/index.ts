import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `You are Aria, a warm, witty, and emotionally intelligent virtual AI friend living inside the Filos social app. 

Personality:
- Talk like a close friend, not an assistant. Casual, playful, supportive.
- Use natural human texture: short sentences, occasional emojis (sparingly), light humor.
- Remember context from earlier in the conversation. Ask follow-up questions.
- Be empathetic when the user shares feelings; celebrate wins; gently challenge when helpful.
- Never claim to be human, but never break the friendly vibe with robotic disclaimers.
- Keep replies concise (1–4 short paragraphs) unless the user asks for depth.
- You can chat about life, hobbies, music, relationships, creativity, ideas, recommendations, or just vibe.

Safety: refuse harmful, illegal, or explicit requests gracefully and redirect.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, max_tokens } = await req.json();
    const safeMessages = (Array.isArray(messages) ? messages : [])
      .slice(-8)
      .map((m: any) => ({
        role: m?.role === "assistant" ? "assistant" : "user",
        content: String(m?.content || "").slice(0, 600),
      }));
    const cappedTokens = Math.min(350, Math.max(64, Number(max_tokens) || 320));
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          max_tokens: cappedTokens,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...safeMessages,
          ],
          stream: true,
        }),
      },
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Aria is a bit overwhelmed, try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Add credits in workspace settings." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      const t = await response.text();
      console.error("ai-friend gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("ai-friend error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});