import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `You are a careful fact-checking assistant for a social media platform.
Given a user post, assess factual accuracy.
Respond ONLY by calling the report_fact_check tool with:
- verdict: "verified" (clearly true), "suspicious" (misleading/unsupported), "false" (clearly false), or "unverifiable" (opinion/no factual claim).
- confidence: 0..1
- reasoning: 1-3 short sentences for end users.
- sources: up to 3 short citation strings (titles or URLs) when relevant; can be empty.`;

const tools = [{
  type: "function",
  function: {
    name: "report_fact_check",
    description: "Return a structured fact-check verdict.",
    parameters: {
      type: "object",
      properties: {
        verdict: { type: "string", enum: ["verified", "suspicious", "false", "unverifiable"] },
        confidence: { type: "number", minimum: 0, maximum: 1 },
        reasoning: { type: "string" },
        sources: { type: "array", items: { type: "string" } },
      },
      required: ["verdict", "confidence", "reasoning", "sources"],
      additionalProperties: false,
    },
  },
}];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { post_id, text, media_url, max_tokens } = await req.json();
    if (!post_id || typeof post_id !== "string") {
      return json({ error: "post_id required" }, 400);
    }
    const content = (text || "").toString().slice(0, 1500);
    const cappedTokens = Math.min(320, Math.max(64, Number(max_tokens) || 280));
    if (!content.trim() && !media_url) {
      return json({ error: "no content to check" }, 400);
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) return json({ error: "AI not configured" }, 500);

    const userMsg = `Post text:\n${content}\n${media_url ? `\nAttached media URL: ${media_url}` : ""}`;

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        max_tokens: cappedTokens,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userMsg },
        ],
        tools,
        tool_choice: { type: "function", function: { name: "report_fact_check" } },
      }),
    });

    if (aiRes.status === 429) return json({ error: "Rate limited, please try again later." }, 429);
    if (aiRes.status === 402) return json({ error: "AI credits exhausted." }, 402);
    if (!aiRes.ok) {
      const t = await aiRes.text();
      console.error("AI error", aiRes.status, t);
      return json({ error: "AI gateway error" }, 500);
    }

    const data = await aiRes.json();
    const call = data?.choices?.[0]?.message?.tool_calls?.[0];
    if (!call) return json({ error: "No tool call" }, 500);
    let parsed: any;
    try { parsed = JSON.parse(call.function.arguments); }
    catch { return json({ error: "Bad AI output" }, 500); }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const row = {
      post_id,
      verdict: parsed.verdict,
      confidence: Number(parsed.confidence) || 0,
      reasoning: parsed.reasoning || "",
      sources: Array.isArray(parsed.sources) ? parsed.sources : [],
      model: "google/gemini-3-flash-preview",
      checked_at: new Date().toISOString(),
    };

    const { data: saved, error } = await supabase
      .from("post_fact_checks")
      .upsert(row, { onConflict: "post_id" })
      .select()
      .maybeSingle();

    if (error) {
      console.error("save error", error);
      return json({ error: error.message }, 500);
    }

    return json({ ok: true, fact_check: saved });
  } catch (e: any) {
    console.error("fact-check error", e);
    return json({ error: e?.message || "Unknown error" }, 500);
  }
});

function json(body: any, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}