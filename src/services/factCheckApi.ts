import { supabase } from "@/integrations/supabase/client";
import {
  DAILY_AI_LIMIT,
  FACT_CHECK_MAX_CHARS,
  FACT_CHECK_MAX_TOKENS,
  consumeAiQuota,
} from "@/services/aiQuota";

export type FactVerdict = "verified" | "suspicious" | "false" | "unverifiable";

export interface FactCheck {
  id: string;
  post_id: string;
  verdict: FactVerdict;
  confidence: number;
  reasoning: string;
  sources: string[];
  checked_at: string;
}

const LOVABLE_SUPABASE_URL = import.meta.env.VITE_LOVABLE_SUPABASE_URL;
const LOVABLE_SUPABASE_KEY = import.meta.env.VITE_LOVABLE_SUPABASE_PUBLISHABLE_KEY;

export async function getFactCheck(postId: string): Promise<FactCheck | null> {
  if (LOVABLE_SUPABASE_URL && LOVABLE_SUPABASE_KEY) {
    try {
      const res = await fetch(
        `${LOVABLE_SUPABASE_URL}/rest/v1/post_fact_checks?post_id=eq.${encodeURIComponent(postId)}&select=*&limit=1`,
        {
          headers: {
            apikey: LOVABLE_SUPABASE_KEY,
            Authorization: `Bearer ${LOVABLE_SUPABASE_KEY}`,
          },
        }
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows[0]) return rows[0] as FactCheck;
      }
    } catch {
      // fall back to primary supabase
    }
  }

  const { data, error } = await supabase
    .from("post_fact_checks" as any)
    .select("*")
    .eq("post_id", postId)
    .maybeSingle();
  if (error) return null;
  return data as any;
}

export async function runFactCheck(postId: string, text: string, mediaUrl?: string): Promise<FactCheck | null> {
  const quota = await consumeAiQuota("fact_check", DAILY_AI_LIMIT);
  if (!quota.allowed) {
    throw new Error(quota.error || `Daily limit reached (${DAILY_AI_LIMIT} fact-checks per day).`);
  }

  const trimmedText = (text || "").slice(0, FACT_CHECK_MAX_CHARS);

  if (LOVABLE_SUPABASE_URL && LOVABLE_SUPABASE_KEY) {
    const res = await fetch(`${LOVABLE_SUPABASE_URL}/functions/v1/fact-check`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: LOVABLE_SUPABASE_KEY,
        Authorization: `Bearer ${LOVABLE_SUPABASE_KEY}`,
      },
      body: JSON.stringify({
        post_id: postId,
        text: trimmedText,
        media_url: mediaUrl,
        max_tokens: FACT_CHECK_MAX_TOKENS,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || `Fact-check failed (${res.status})`);
    if (data?.error) throw new Error(data.error);
    return data?.fact_check ?? null;
  }

  const { data, error } = await supabase.functions.invoke("fact-check", {
    body: {
      post_id: postId,
      text: trimmedText,
      media_url: mediaUrl,
      max_tokens: FACT_CHECK_MAX_TOKENS,
    },
  });
  if (error) throw error;
  if ((data as any)?.error) throw new Error((data as any).error);
  return (data as any)?.fact_check ?? null;
}

export async function reportContent(params: {
  contentType: "post" | "clip" | "comment" | "profile";
  contentId: string;
  reason: string;
  details?: string;
}) {
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id;
  if (!uid) throw new Error("Not signed in");
  const { error } = await supabase.from("content_reports" as any).insert({
    reporter_id: uid,
    content_type: params.contentType,
    content_id: params.contentId,
    reason: params.reason,
    details: params.details ?? null,
  });
  if (error) throw error;
}