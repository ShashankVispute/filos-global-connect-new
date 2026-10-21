import { useCallback, useEffect, useState } from "react";
import { MapPin, Plus, Loader2, X, Lock } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import VerifiedBadge from "@/components/common/VerifiedBadge";
import StoryModal from "@/components/home/StoryModal";
import { getPosition } from "@/lib/geo";

const db = supabase as any;

const EventStories = ({ dropId, isOwner, expired }: { dropId: string; isOwner: boolean; expired: boolean }) => {
  const [stories, setStories] = useState<any[] | null>(null);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [checkin, setCheckin] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<any>(null);

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession();
    const me = s.session?.user.id;
    const [{ data }, { data: c }] = await Promise.all([
      db.from("stories").select("*").eq("event_drop_id", dropId).order("created_at", { ascending: false }),
      me ? db.from("event_checkins").select("*").eq("drop_id", dropId).eq("profile_id", me).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    const list = data || [];
    const ids = [...new Set(list.map((x: any) => x.profile_id))] as string[];
    if (ids.length) {
      const { data: p } = await supabase.from("profiles").select("id, username, avatar_url").in("id", ids);
      setProfiles(Object.fromEntries((p || []).map((x: any) => [x.id, x])));
    }
    setStories(list); setCheckin(c);
  }, [dropId]);

  useEffect(() => {
    load();
    const ch = supabase.channel(`event-stories-${dropId}`)
      .on("postgres_changes" as any, { event: "*", schema: "public", table: "stories", filter: `event_drop_id=eq.${dropId}` }, load).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [dropId, load]);

  const checkIn = async () => {
    setBusy(true);
    const p = await getPosition();
    if (!p) { setBusy(false); return toast.error("Allow location access to check in"); }
    const { data: s } = await supabase.auth.getSession();
    const me = s.session?.user.id;
    if (!me) { setBusy(false); return toast.error("Please sign in"); }

    // Compute distance from drop location client-side
    let distanceM: number | null = null;
    let verified = false;
    const { data: dropData } = await db.from("drops").select("lat, lng").eq("id", dropId).maybeSingle();
    if (dropData?.lat != null && dropData?.lng != null) {
      const R = 6371000;
      const lat1 = p.lat * Math.PI / 180, lat2 = dropData.lat * Math.PI / 180;
      const dLat = lat2 - lat1, dLng = (dropData.lng - p.lng) * Math.PI / 180;
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
      distanceM = 2 * R * Math.asin(Math.sqrt(a));
      verified = distanceM <= 1000;
    } else {
      // Drop has no location — allow check-in anyway
      verified = true;
    }

    const { data, error } = await db.from("event_checkins").upsert(
      { drop_id: dropId, profile_id: me, lat: p.lat, lng: p.lng, distance_m: distanceM, verified },
      { onConflict: "drop_id,profile_id" }
    ).select().single();
    setBusy(false);
    if (error) return toast.error("Check-in failed");
    setCheckin(data);
    if (verified) {
      toast.success("You're checked in — event stories unlocked!");
    } else {
      toast.error(distanceM ? `You're ${Math.round(distanceM)}m away. Get within 1 km.` : "Too far from the event");
    }
    load();
  };

  const view = (st: any) => {
    setOpen(st);
    supabase.auth.getSession().then(({ data }) => {
      const me = data.session?.user.id;
      if (me && me !== st.profile_id) db.from("story_views").upsert({ story_id: st.id, viewer_id: me }, { onConflict: "story_id,viewer_id", ignoreDuplicates: true }).then(() => {});
    });
  };

  const attendee = isOwner || checkin?.verified;

  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2">
        <h2 className="font-bold text-sm">Event stories</h2>
        {attendee && <span className="text-[10px] font-bold text-primary flex items-center gap-1"><MapPin size={11} /> {isOwner ? "Organizer" : "Checked in"}</span>}
        <div className="ml-auto flex gap-2">
          {!isOwner && !checkin?.verified && !expired && (
            <button onClick={checkIn} disabled={busy} className="px-3 py-1 rounded-full bg-muted text-xs font-semibold flex items-center gap-1">
              {busy ? <Loader2 size={12} className="animate-spin" /> : <MapPin size={12} />} Check in
            </button>
          )}
          {!expired && <button onClick={() => setAdding(true)} className="px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center gap-1"><Plus size={12} /> Story</button>}
        </div>
      </div>
      {!attendee && <p className="text-[11px] text-muted-foreground flex items-center gap-1"><Lock size={11} /> Check in at the venue to see private stories from attendees.</p>}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide">
        {stories === null && [0, 1, 2].map((i) => <div key={i} className="w-20 h-32 rounded-xl bg-muted shrink-0" />)}
        {stories?.length === 0 && <p className="text-xs text-muted-foreground py-4">No event stories yet.</p>}
        {stories?.map((st) => (
          <button key={st.id} onClick={() => view(st)} className="relative w-20 h-32 rounded-xl overflow-hidden shrink-0 bg-muted">
            {st.media_type === "video" ? <video src={st.media_url} className="w-full h-full object-cover" muted playsInline /> : <img src={st.media_url} className="w-full h-full object-cover" alt="" />}
            <VerifiedBadge status={st.verification_status} compact className="absolute top-1 right-1" />
            {st.visibility === "private" && <Lock size={12} className="absolute top-1.5 left-1.5 text-background" />}
            <span className="absolute bottom-1 inset-x-1 text-[10px] text-background font-semibold truncate">@{profiles[st.profile_id]?.username || "user"}</span>
          </button>
        ))}
      </div>

      <StoryModal open={adding} onOpenChange={setAdding} defaultEventId={dropId} onPosted={load} />
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="p-0 max-w-sm bg-foreground border-0 overflow-hidden [&>button]:hidden">
          {open && (
            <div className="relative aspect-[9/16]">
              {open.media_type === "video" ? <video src={open.media_url} className="w-full h-full object-cover" autoPlay playsInline controls /> : <img src={open.media_url} className="w-full h-full object-cover" alt="" />}
              <div className="absolute top-0 inset-x-0 p-3 flex items-center gap-2 bg-gradient-to-b from-foreground/70 to-transparent text-background">
                <img src={profiles[open.profile_id]?.avatar_url || "/placeholder.svg"} className="w-8 h-8 rounded-full" alt="" />
                <span className="text-sm font-semibold">@{profiles[open.profile_id]?.username || "user"}</span>
                <VerifiedBadge status={open.verification_status} reasons={open.verification_reasons} />
                <button onClick={() => setOpen(null)} className="ml-auto" aria-label="Close"><X size={20} /></button>
              </div>
              {open.verification_status !== "verified" && open.verification_reasons?.length > 0 && (
                <p className="absolute bottom-3 inset-x-3 text-[11px] text-background bg-foreground/60 rounded-lg p-2">{open.verification_reasons.join(" · ")}</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};
export default EventStories;
