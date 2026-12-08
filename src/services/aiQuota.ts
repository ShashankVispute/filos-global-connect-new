import { supabase } from "@/integrations/supabase/client";

export type AiQuotaKind = "ai_friend" | "fact_check";

export const DAILY_AI_LIMIT = 5;
export const AI_FRIEND_MAX_CHARS = 500;
export const AI_FRIEND_MAX_TOKENS = 320;
export const FACT_CHECK_MAX_CHARS = 1500;
export const FACT_CHECK_MAX_TOKENS = 280;

export interface AiQuotaResult {
  allowed: boolean;
  used: number;
  remaining: number;
  limit: number;
  error?: string;
}

export async function getAiQuotaStatus(kind: AiQuotaKind, limit = DAILY_AI_LIMIT): Promise<AiQuotaResult> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { allowed: false, used: 0, remaining: 0, limit, error: "Sign in required" };
  }

  const today = new Date().toISOString().slice(0, 10);
  const { data } = await (supabase as any)
    .from("ai_usage_daily")
    .select("used_count")
    .eq("user_id", user.id)
    .eq("usage_date", today)
    .eq("kind", kind)
    .maybeSingle();

  const used = data?.used_count ?? 0;
  return {
    allowed: used < limit,
    used,
    remaining: Math.max(0, limit - used),
    limit,
  };
}

export async function consumeAiQuota(kind: AiQuotaKind, limit = DAILY_AI_LIMIT): Promise<AiQuotaResult> {
  const { data, error } = await (supabase as any).rpc("consume_ai_quota", {
    p_kind: kind,
    p_limit: limit,
  });

  if (error || !data) {
    return {
      allowed: false,
      used: limit,
      remaining: 0,
      limit,
      error: error?.message || "Could not verify daily AI limit",
    };
  }

  return data as AiQuotaResult;
}
