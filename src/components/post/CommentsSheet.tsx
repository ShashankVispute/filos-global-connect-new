import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProfileId } from "@/hooks/useCurrentProfileId";
import { toast } from "sonner";
import { Send, Reply, Trash2 } from "lucide-react";
import SafeImage from "@/components/common/SafeImage";

interface CommentRow {
  id: string;
  post_id: string;
  profile_id: string;
  parent_comment_id: string | null;
  content: string;
  created_at: string;
  profiles?: { username?: string; display_name?: string; avatar_url?: string | null };
}

const sb = supabase as any;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  postId: string;
  onCountChange?: (count: number) => void;
}

export default function CommentsSheet({ open, onOpenChange, postId, onCountChange }: Props) {
  const { profileId } = useCurrentProfileId();
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<CommentRow | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data } = await sb
      .from("post_comments")
      .select("*, profiles!post_comments_profile_id_fkey(username,display_name,avatar_url)")
      .eq("post_id", postId)
      .order("created_at", { ascending: true });
    // fallback if FK alias not present
    let rows = data;
    if (!rows) {
      const r = await sb.from("post_comments").select("*").eq("post_id", postId).order("created_at", { ascending: true });
      rows = r.data || [];
      const ids = Array.from(new Set(rows.map((c: any) => c.profile_id)));
      if (ids.length) {
        const { data: profs } = await sb.from("profiles").select("id,username,display_name,avatar_url").in("id", ids);
        const map = new Map((profs || []).map((p: any) => [p.id, p]));
        rows = rows.map((c: any) => ({ ...c, profiles: map.get(c.profile_id) }));
      }
    }
    setComments(rows || []);
    onCountChange?.(rows?.length || 0);
    setLoading(false);
  };

  useEffect(() => {
    if (open) load();
  }, [open, postId]);

  const submit = async () => {
    if (!text.trim()) return;
    if (!profileId) {
      toast.error("Sign in to comment");
      return;
    }
    const { error } = await sb.from("post_comments").insert({
      post_id: postId,
      profile_id: profileId,
      parent_comment_id: replyTo?.id ?? null,
      content: text.trim(),
    });
    if (error) {
      toast.error("Couldn't post comment");
      return;
    }
    // bump counter
    const { data: cur } = await sb.from("posts").select("comments_count").eq("id", postId).single();
    await sb.from("posts").update({ comments_count: (cur?.comments_count || 0) + 1 }).eq("id", postId);
    setText("");
    setReplyTo(null);
    load();
  };

  const remove = async (id: string) => {
    await sb.from("post_comments").delete().eq("id", id);
    const { data: cur } = await sb.from("posts").select("comments_count").eq("id", postId).single();
    await sb.from("posts").update({ comments_count: Math.max(0, (cur?.comments_count || 1) - 1) }).eq("id", postId);
    load();
  };

  const roots = comments.filter((c) => !c.parent_comment_id);
  const repliesOf = (id: string) => comments.filter((c) => c.parent_comment_id === id);

  const Item = ({ c, indent = false }: { c: CommentRow; indent?: boolean }) => (
    <div className={indent ? "ml-10 mt-2" : "mt-3"}>
      <div className="flex gap-3">
        <SafeImage src={c.profiles?.avatar_url || ""} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="bg-muted/50 rounded-2xl px-3 py-2">
            <div className="text-xs font-semibold">{c.profiles?.display_name || c.profiles?.username || "User"}</div>
            <div className="text-sm break-words">{c.content}</div>
          </div>
          <div className="flex gap-3 mt-1 text-xs text-muted-foreground">
            <button onClick={() => setReplyTo(c)} className="flex items-center gap-1 hover:text-foreground">
              <Reply size={12} /> Reply
            </button>
            {c.profile_id === profileId && (
              <button onClick={() => remove(c.id)} className="flex items-center gap-1 hover:text-destructive">
                <Trash2 size={12} /> Delete
              </button>
            )}
            <span>{new Date(c.created_at).toLocaleDateString()}</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[80vh] flex flex-col p-0">
        <SheetHeader className="p-4 border-b">
          <SheetTitle>Comments</SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {loading && <div className="text-center text-sm text-muted-foreground py-8">Loading…</div>}
          {!loading && roots.length === 0 && (
            <div className="text-center text-sm text-muted-foreground py-12">Be the first to comment</div>
          )}
          {roots.map((c) => (
            <div key={c.id}>
              <Item c={c} />
              {repliesOf(c.id).map((r) => (
                <Item key={r.id} c={r} indent />
              ))}
            </div>
          ))}
        </div>
        <div className="border-t p-3 bg-background">
          {replyTo && (
            <div className="text-xs text-muted-foreground mb-2 flex justify-between">
              Replying to {replyTo.profiles?.username || "user"}
              <button onClick={() => setReplyTo(null)} className="underline">Cancel</button>
            </div>
          )}
          <div className="flex gap-2">
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Add a comment…"
              onKeyDown={(e) => e.key === "Enter" && submit()}
            />
            <Button size="icon" onClick={submit} disabled={!text.trim()}>
              <Send size={16} />
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
