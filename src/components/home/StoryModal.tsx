import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Plus, Camera, Image, X, MapPin, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useRef, useState } from "react";
import { useStories } from "@/contexts/StoriesContext";
import { supabase } from "@/integrations/supabase/client";
import { getPosition, sha256, distanceM } from "@/lib/geo";
import { cn } from "@/lib/utils";

interface StoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultEventId?: string | null;
  onPosted?: () => void;
}

type Vis = "everyone" | "public" | "private";
const db = supabase as any;

const StoryModal = ({ open, onOpenChange, defaultEventId = null, onPosted }: StoryModalProps) => {
  const { toast } = useToast();
  const { addStory } = useStories();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fromCamera, setFromCamera] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [events, setEvents] = useState<{ id: string; title: string; dist: number }[]>([]);
  const [eventId, setEventId] = useState<string | null>(defaultEventId);
  const [vis, setVis] = useState<Vis>(defaultEventId ? "public" : "everyone");
  const [audience, setAudience] = useState("");

  const locate = async () => {
    setLocating(true);
    const p = await getPosition();
    setPos(p);
    if (p) {
      const { data } = await db.from("drops").select("id, title, lat, lng").gt("expires_at", new Date().toISOString()).not("lat", "is", null).limit(200);
      const near = (data || []).map((d: any) => ({ id: d.id, title: d.title, dist: distanceM(p, { lat: d.lat, lng: d.lng }) }))
        .filter((d: any) => d.dist <= 1000 || d.id === defaultEventId).sort((a: any, b: any) => a.dist - b.dist);
      setEvents(near);
    }
    setLocating(false);
  };

  useEffect(() => { if (open) { setEventId(defaultEventId); setVis(defaultEventId ? "public" : "everyone"); locate(); } }, [open, defaultEventId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFileSelect = (camera: boolean) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/") && !f.type.startsWith("video/")) {
      return toast({ title: "Invalid file", description: "Please select an image or video", variant: "destructive" });
    }
    setFile(f); setFromCamera(camera); setPreviewImage(URL.createObjectURL(f));
  };

  const reset = () => {
    setPreviewImage(null); setFile(null); setAudience("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const handleUploadStory = async () => {
    if (!file) return;
    if (vis !== "everyone" && !eventId) return toast({ title: "Pick an event", description: "Public and private event stories need an event", variant: "destructive" });
    setIsUploading(true);
    try {
      let ids: string[] = [];
      const names = audience.split(/[\s,]+/).map((s) => s.replace(/^@/, "").toLowerCase()).filter(Boolean);
      if (vis === "private" && names.length) {
        const { data } = await supabase.from("profiles").select("id, username").in("username", names);
        ids = (data || []).map((p: any) => p.id);
        if (ids.length < names.length) toast({ title: "Some usernames weren't found", description: "Only found users were added" });
      }
      const hash = await sha256(file).catch(() => null);
      await addStory(file, { capturedInApp: fromCamera, eventDropId: eventId, visibility: vis, position: pos, hash, audience: ids });
      toast({ title: "Story shared", description: "Your story is live for 24 hours" });
      reset(); onPosted?.(); onOpenChange(false);
    } catch (e: any) {
      toast({ title: "Upload failed", description: e.message || "Try again", variant: "destructive" });
    } finally { setIsUploading(false); }
  };

  const VIS: { k: Vis; label: string; hint: string }[] = [
    { k: "everyone", label: "Everyone", hint: "Normal story" },
    { k: "public", label: "Event public", hint: "Anyone around the event" },
    { k: "private", label: "Event private", hint: "Attendees + people you pick" },
  ];

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Plus size={20} /> Add Your Story</DialogTitle>
          <DialogDescription>Take a photo in the app at an event to get a Verified badge</DialogDescription>
        </DialogHeader>

        <input ref={fileInputRef} type="file" accept="image/*,video/*" onChange={handleFileSelect(false)} className="hidden" />
        <input ref={cameraInputRef} type="file" accept="image/*,video/*" capture="environment" onChange={handleFileSelect(true)} className="hidden" />

        {previewImage ? (
          <div className="space-y-4">
            <div className="relative aspect-[9/16] max-h-[300px] bg-foreground rounded-lg overflow-hidden mx-auto">
              {file?.type.startsWith("video") ? <video src={previewImage} className="w-full h-full object-cover" controls playsInline /> : <img src={previewImage} alt="Story preview" className="w-full h-full object-cover" />}
              <Button variant="ghost" size="icon" onClick={reset} className="absolute top-2 right-2 bg-foreground/50 text-background rounded-full"><X size={20} /></Button>
            </div>

            <div className="text-xs flex items-center gap-2 text-muted-foreground">
              <MapPin size={14} />
              {locating ? "Finding your location…" : pos ? "Location confirmed" : "Location unavailable — story won't be verified"}
              {!locating && !pos && <button onClick={locate} className="text-primary font-semibold">Retry</button>}
              {!fromCamera && <span className="ml-auto">Gallery uploads are unverified</span>}
            </div>

            <div>
              <p className="text-sm font-semibold mb-1">Event</p>
              <select value={eventId || ""} onChange={(e) => { const v = e.target.value || null; setEventId(v); if (!v) setVis("everyone"); else if (vis === "everyone") setVis("public"); }}
                className="w-full h-10 rounded-lg bg-muted px-3 text-sm">
                <option value="">No event</option>
                {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title} · {Math.round(ev.dist)}m away</option>)}
              </select>
              {!locating && pos && events.length === 0 && <p className="text-xs text-muted-foreground mt-1">No live events within 1 km.</p>}
            </div>

            <div>
              <p className="text-sm font-semibold mb-1">Who can see?</p>
              <div className="grid grid-cols-3 gap-2">
                {VIS.map((v) => (
                  <button key={v.k} disabled={v.k !== "everyone" && !eventId} onClick={() => setVis(v.k)}
                    className={cn("rounded-lg p-2 text-left text-xs border disabled:opacity-40", vis === v.k ? "border-primary bg-primary/10" : "border-border")}>
                    <span className="font-bold block">{v.label}</span><span className="text-muted-foreground">{v.hint}</span>
                  </button>
                ))}
              </div>
              {vis === "private" && (
                <input value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="Also share with: @user1, @user2"
                  className="mt-2 w-full h-10 rounded-lg bg-muted px-3 text-sm" />
              )}
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={reset}>Cancel</Button>
              <Button onClick={handleUploadStory} className="flex-1 bg-gradient-primary" disabled={isUploading || locating}>
                {isUploading ? <><Loader2 size={16} className="animate-spin" /> Uploading…</> : "Share Story"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Button onClick={() => cameraInputRef.current?.click()} className="w-full flex items-center gap-3 p-6 bg-gradient-primary hover:opacity-90">
              <Camera size={24} />
              <div className="text-left"><p className="font-medium">Take Photo</p><p className="text-sm opacity-90">Can be verified</p></div>
            </Button>
            <Button onClick={() => fileInputRef.current?.click()} variant="outline" className="w-full flex items-center gap-3 p-6">
              <Image size={24} />
              <div className="text-left"><p className="font-medium">Choose from Gallery</p><p className="text-sm text-muted-foreground">Won't be verified</p></div>
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default StoryModal;
