import { supabase } from "@/integrations/supabase/client";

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

export async function getFactCheck(postId: string): Promise<FactCheck | null> {
  const { data, error } = await supabase
    .from("post_fact_checks" as any)
    .select("*")
    .eq("post_id", postId)
    .maybeSingle();
  if (error) return null;
  return data as any;
}

export async function runFactCheck(postId: string, text: string, mediaUrl?: string): Promise<FactCheck | null> {
  const { data, error } = await supabase.functions.invoke("fact-check", {
    body: { post_id: postId, text, media_url: mediaUrl },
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