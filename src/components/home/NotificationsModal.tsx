import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Bell, MessageCircle, UserPlus, Check, ImagePlus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { notifyRead } from "@/hooks/useUnreadCounts";

const db = supabase as any;
interface Props { open: boolean; onOpenChange: (open: boolean) => void }

const LABEL: Record<string, string> = { join: "joined your Drop", contribution: "added to your Drop", comment: "commented on your Drop" };

const NotificationsModal = ({ open, onOpenChange }: Props) => {
  const nav = useNavigate();
  const [items, setItems] = useState<any[] | null>(null);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [drops, setDrops] = useState<Record<string, any>>({});

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession();
    const me = s.session?.user.id;
    if (!me) return setItems([]);
    const { data } = await db.from("drop_notifications").select("*").eq("recipient_id", me).order("created_at", { ascending: false }).limit(50);
    const list = data || [];
    const pids = [...new Set(list.map((n: any) => n.actor_id).filter(Boolean))] as string[];
    const dids = [...new Set(list.map((n: any) => n.drop_id))] as string[];
    const [{ data: p }, { data: d }] = await Promise.all([
      pids.length ? supabase.from("profiles").select("id, username, avatar_url").in("id", pids) : Promise.resolve({ data: [] as any[] }),
      dids.length ? db.from("drops").select("id, title").in("id", dids) : Promise.resolve({ data: [] }),
    ]);
    setProfiles(Object.fromEntries((p || []).map((x: any) => [x.id, x])));
    setDrops(Object.fromEntries((d || []).map((x: any) => [x.id, x])));
    setItems(list);
  }, []);

  useEffect(() => { if (open) load(); }, [open, load]);

  const markRead = async (ids?: string[]) => {
    const targets = ids ?? (items || []).filter((n) => !n.is_read).map((n) => n.id);
    if (!targets.length) return;
    setItems((prev) => (prev || []).map((n) => (targets.includes(n.id) ? { ...n, is_read: true } : n)));
    await db.from("drop_notifications").update({ is_read: true }).in("id", targets);
    notifyRead();
  };

  const icon = (k: string) => k === "join" ? <UserPlus size={14} className="text-primary" /> : k === "comment" ? <MessageCircle size={14} className="text-primary" /> : <ImagePlus size={14} className="text-primary" />;
  const unread = (items || []).filter((n) => !n.is_read).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between pr-6">
            <span className="flex items-center gap-2"><Bell size={20} /> Notifications
              {unread > 0 && <span className="bg-destructive text-destructive-foreground text-xs px-2 py-0.5 rounded-full">{unread}</span>}
            </span>
            {unread > 0 && <button onClick={() => markRead()} className="text-sm text-primary flex items-center gap-1"><Check size={14} /> Mark all read</button>}
          </DialogTitle>
          <DialogDescription>Activity on your Drops and events</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {items === null && [0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full rounded-lg" />)}
          {items?.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">You're all caught up.</p>}
          {items?.map((n) => {
            const p = profiles[n.actor_id];
            return (
              <button key={n.id} onClick={() => { markRead([n.id]); onOpenChange(false); nav(`/drops/${n.drop_id}`); }}
                className={`w-full text-left flex items-center gap-3 p-3 rounded-lg hover:bg-muted ${!n.is_read ? "bg-primary/5 border-l-2 border-primary" : ""}`}>
                <img src={p?.avatar_url || "/placeholder.svg"} alt="" className="w-10 h-10 rounded-full object-cover" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2"><span className="font-medium text-sm">@{p?.username || "someone"}</span>{icon(n.kind)}</div>
                  <p className="text-sm text-muted-foreground truncate">{LABEL[n.kind] || "new activity"} · {drops[n.drop_id]?.title || "Drop"}</p>
                  <p className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}</p>
                </div>
                {!n.is_read && <span className="w-2 h-2 bg-primary rounded-full" />}
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
};
export default NotificationsModal;
