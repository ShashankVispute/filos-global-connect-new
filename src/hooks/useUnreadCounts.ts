import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const db = supabase as any;

/** Real unread counts for notifications and messages, kept live via realtime. */
export function useUnreadCounts() {
  const [me, setMe] = useState<string | null>(null);
  const [notifications, setNotifications] = useState(0);
  const [messages, setMessages] = useState(0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setMe(data.session?.user.id ?? null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setMe(s?.user.id ?? null));
    return () => subscription.unsubscribe();
  }, []);

  const loadNotifs = useCallback(async () => {
    if (!me) return setNotifications(0);
    const { count } = await db.from("drop_notifications").select("id", { count: "exact", head: true }).eq("recipient_id", me).eq("is_read", false);
    setNotifications(count || 0);
  }, [me]);

  const loadMessages = useCallback(async () => {
    if (!me) return setMessages(0);
    const { data: parts } = await db.from("conversation_participants").select("conversation_id, last_read_at").eq("profile_id", me);
    if (!parts?.length) return setMessages(0);
    const counts = await Promise.all(parts.map(async (p: any) => {
      let q = db.from("messages").select("id", { count: "exact", head: true }).eq("conversation_id", p.conversation_id).neq("sender_id", me);
      if (p.last_read_at) q = q.gt("created_at", p.last_read_at);
      const { count } = await q;
      return count || 0;
    }));
    setMessages(counts.reduce((a, b) => a + b, 0));
  }, [me]);

  useEffect(() => {
    loadNotifs(); loadMessages();
    if (!me) return;
    const ch = supabase.channel(`unread-${me}-${Math.random().toString(36).slice(2, 7)}`)
      .on("postgres_changes" as any, { event: "*", schema: "public", table: "drop_notifications", filter: `recipient_id=eq.${me}` }, loadNotifs)
      .on("postgres_changes" as any, { event: "INSERT", schema: "public", table: "messages" }, loadMessages)
      .on("postgres_changes" as any, { event: "UPDATE", schema: "public", table: "conversation_participants", filter: `profile_id=eq.${me}` }, loadMessages)
      .subscribe();
    const onRead = () => { loadNotifs(); loadMessages(); };
    window.addEventListener("filos:read", onRead);
    return () => { supabase.removeChannel(ch); window.removeEventListener("filos:read", onRead); };
  }, [me, loadNotifs, loadMessages]);

  return { notifications, messages, refresh: () => { loadNotifs(); loadMessages(); } };
}

export const notifyRead = () => window.dispatchEvent(new Event("filos:read"));
