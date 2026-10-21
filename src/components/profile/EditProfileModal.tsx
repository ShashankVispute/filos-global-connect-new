import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Camera, Loader2, ImagePlus, Globe, Music, Tv, User, Cake, Heart, Info, AtSign } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { UserProfile } from "@/hooks/useUserProfile";

interface EditProfileModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: UserProfile;
  onSave: (updates: Partial<UserProfile>) => Promise<void>;
}

const GENDER_OPTIONS = ["female", "male", "non-binary", "prefer not to say"];
const RELATIONSHIP_OPTIONS = ["single", "taken", "it's complicated", "prefer not to say"];

const SectionHeader = ({ icon: Icon, label }: { icon: React.ElementType; label: string }) => (
  <div className="flex items-center gap-2 mb-3">
    <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
      <Icon size={13} className="text-primary" />
    </div>
    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</h3>
  </div>
);

const EditProfileModal = ({ open, onOpenChange, profile, onSave }: EditProfileModalProps) => {
  const { toast } = useToast();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [formData, setFormData] = useState({
    displayName: "",
    username: "",
    bio: "",
    website: "",
    age: "",
    birthday: "",
    gender: "",
    relationshipStatus: "",
    avatarUrl: "",
    coverUrl: "",
    watching: "",
    watchingCover: "",
    listeningTitle: "",
    listeningArtist: "",
    listeningCover: "",
  });

  useEffect(() => {
    if (!open) return;
    setFormData({
      displayName: profile.display_name || "",
      username: profile.username || "",
      bio: profile.bio || "",
      website: (profile as any).website || "",
      age: profile.age ? String(profile.age) : "",
      birthday: profile.birthday || "",
      gender: profile.gender || "",
      relationshipStatus: profile.relationship_status || "",
      avatarUrl: profile.avatar_url || "",
      coverUrl: (profile as any).cover_url || "",
      watching: profile.currently_watching || "",
      watchingCover: profile.currently_watching_cover || "",
      listeningTitle: profile.currently_listening_title || "",
      listeningArtist: profile.currently_listening_artist || "",
      listeningCover: profile.currently_listening_cover || "",
    });
  }, [open, profile]);

  const canSave = useMemo(
    () => formData.displayName.trim().length > 0 && !saving && !uploadingAvatar && !uploadingCover,
    [formData.displayName, saving, uploadingAvatar, uploadingCover]
  );

  const uploadMedia = async (
    file: File,
    folder: string,
    onStart: () => void,
    onDone: (url: string) => void,
    onError: () => void
  ) => {
    onStart();
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const objectPath = `${folder}/${profile.id}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("media").upload(objectPath, file, {
        cacheControl: "3600",
        upsert: true,
        contentType: file.type,
      });
      if (error) throw error;
      const { data } = supabase.storage.from("media").getPublicUrl(objectPath);
      onDone(data.publicUrl);
    } catch {
      onError();
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadMedia(
      file,
      "avatars",
      () => setUploadingAvatar(true),
      (url) => { setFormData((p) => ({ ...p, avatarUrl: url })); setUploadingAvatar(false); toast({ title: "Avatar updated" }); },
      () => { setUploadingAvatar(false); toast({ title: "Upload failed", variant: "destructive" }); }
    );
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadMedia(
      file,
      "covers",
      () => setUploadingCover(true),
      (url) => { setFormData((p) => ({ ...p, coverUrl: url })); setUploadingCover(false); toast({ title: "Cover photo updated" }); },
      () => { setUploadingCover(false); toast({ title: "Cover upload failed", variant: "destructive" }); }
    );
  };

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      await onSave({
        display_name: formData.displayName.trim(),
        bio: formData.bio.trim() || null,
        age: formData.age ? Number(formData.age) : null,
        birthday: formData.birthday.trim() || null,
        gender: formData.gender.trim() || null,
        relationship_status: formData.relationshipStatus.trim() || null,
        avatar_url: formData.avatarUrl.trim() || null,
        website: formData.website.trim() || null,
        currently_watching: formData.watching.trim() || null,
        currently_watching_cover: formData.watchingCover.trim() || null,
        currently_listening_title: formData.listeningTitle.trim() || null,
        currently_listening_artist: formData.listeningArtist.trim() || null,
        currently_listening_cover: formData.listeningCover.trim() || null,
        ...(formData.coverUrl ? { cover_url: formData.coverUrl.trim() } : {}),
      } as any);
      toast({ title: "Profile updated ✨", description: "Your changes are now live." });
      onOpenChange(false);
    } catch {
      toast({ title: "Save failed", description: "Could not update profile.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const set = (key: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setFormData((p) => ({ ...p, [key]: e.target.value }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-xl md:max-w-2xl p-0 max-h-[92vh] overflow-hidden flex flex-col gap-0">
        <DialogHeader className="px-5 pt-5 pb-3 border-b shrink-0">
          <DialogTitle className="text-base sm:text-lg font-bold">Edit Profile</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Manage your public identity, media and activity
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-y-auto flex-1 min-h-0 px-5 py-5 space-y-7">

          {/* ── Cover + Avatar ─────────────────────────────────── */}
          <section>
            <SectionHeader icon={ImagePlus} label="Photos" />

            {/* Cover photo */}
            <div className="relative mb-4">
              <div
                className="w-full h-28 rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden cursor-pointer group border border-dashed border-gray-300 relative"
                onClick={() => coverInputRef.current?.click()}
              >
                {formData.coverUrl ? (
                  <img src={formData.coverUrl} alt="Cover" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-1">
                    <ImagePlus size={20} />
                    <span className="text-xs">Add cover photo</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  {uploadingCover
                    ? <Loader2 size={22} className="text-white animate-spin" />
                    : <Camera size={22} className="text-white" />}
                </div>
              </div>
              <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={handleCoverChange} />

              {/* Avatar overlapping cover */}
              <div className="absolute -bottom-6 left-4">
                <label className="relative group cursor-pointer block">
                  <div className="w-16 h-16 rounded-full ring-4 ring-background overflow-hidden bg-gray-100">
                    <img
                      src={formData.avatarUrl || "/placeholder.svg"}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div
                    className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    {uploadingAvatar ? <Loader2 size={14} className="text-white animate-spin" /> : <Camera size={14} className="text-white" />}
                  </div>
                </label>
                <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
              </div>
            </div>

            {/* Avatar URL input (below the cover overlap) */}
            <div className="pt-8 space-y-2">
              <Label htmlFor="avatarUrl" className="text-xs text-muted-foreground">Or paste avatar URL directly</Label>
              <Input
                id="avatarUrl"
                value={formData.avatarUrl}
                onChange={set("avatarUrl")}
                placeholder="https://..."
                className="text-sm h-9"
              />
            </div>
          </section>

          <div className="h-px bg-border" />

          {/* ── Identity ────────────────────────────────────────── */}
          <section>
            <SectionHeader icon={User} label="Identity" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="displayName">Display Name <span className="text-destructive">*</span></Label>
                <Input id="displayName" value={formData.displayName} onChange={set("displayName")} placeholder="Your display name" />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="username" className="flex items-center gap-1">
                  <AtSign size={12} /> Username
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm select-none">@</span>
                  <Input
                    id="username"
                    value={formData.username}
                    onChange={set("username")}
                    placeholder="yourhandle"
                    className="pl-7"
                    disabled
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">Username changes are not supported yet.</p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="age">Age</Label>
                <Input id="age" type="number" inputMode="numeric" min={1} max={120} value={formData.age} onChange={set("age")} placeholder="26" />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="birthday" className="flex items-center gap-1"><Cake size={12} /> Birthday</Label>
                <Input id="birthday" type="date" value={formData.birthday} onChange={set("birthday")} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gender">Gender</Label>
                <Select
                  value={formData.gender || "__none"}
                  onValueChange={(v) => setFormData((p) => ({ ...p, gender: v === "__none" ? "" : v }))}
                >
                  <SelectTrigger id="gender"><SelectValue placeholder="Select gender" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Not set</SelectItem>
                    {GENDER_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="relationshipStatus" className="flex items-center gap-1"><Heart size={12} /> Relationship</Label>
                <Select
                  value={formData.relationshipStatus || "__none"}
                  onValueChange={(v) => setFormData((p) => ({ ...p, relationshipStatus: v === "__none" ? "" : v }))}
                >
                  <SelectTrigger id="relationshipStatus"><SelectValue placeholder="Select status" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Not set</SelectItem>
                    {RELATIONSHIP_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </section>

          <div className="h-px bg-border" />

          {/* ── About ───────────────────────────────────────────── */}
          <section>
            <SectionHeader icon={Info} label="About" />
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  value={formData.bio}
                  onChange={(e) => setFormData((p) => ({ ...p, bio: e.target.value }))}
                  placeholder="Tell everyone who you are ✨"
                  rows={3}
                  maxLength={200}
                  className="resize-none"
                />
                <p className="text-[11px] text-muted-foreground text-right">{formData.bio.length}/200</p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="website" className="flex items-center gap-1"><Globe size={12} /> Website</Label>
                <Input
                  id="website"
                  value={formData.website}
                  onChange={set("website")}
                  placeholder="https://yoursite.com"
                  type="url"
                />
              </div>
            </div>
          </section>

          <div className="h-px bg-border" />

          {/* ── Currently Listening ─────────────────────────────── */}
          <section>
            <SectionHeader icon={Music} label="Currently Listening" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="listeningTitle">Track Title</Label>
                <Input id="listeningTitle" value={formData.listeningTitle} onChange={set("listeningTitle")} placeholder="Like That" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="listeningArtist">Artist</Label>
                <Input id="listeningArtist" value={formData.listeningArtist} onChange={set("listeningArtist")} placeholder="Future" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="listeningCover">Album Cover URL</Label>
                <Input id="listeningCover" value={formData.listeningCover} onChange={set("listeningCover")} placeholder="https://..." />
              </div>
            </div>
          </section>

          <div className="h-px bg-border" />

          {/* ── Currently Watching ──────────────────────────────── */}
          <section>
            <SectionHeader icon={Tv} label="Currently Watching" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="watching">Show / Movie</Label>
                <Input id="watching" value={formData.watching} onChange={set("watching")} placeholder="Dune: Part 2" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="watchingCover">Cover URL</Label>
                <Input id="watchingCover" value={formData.watchingCover} onChange={set("watchingCover")} placeholder="https://..." />
              </div>
            </div>
          </section>

        </div>

        {/* Footer */}
        <div className="border-t p-4 sm:px-6 flex gap-3 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 shrink-0">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={handleSave} disabled={!canSave}>
            {saving ? <Loader2 size={14} className="mr-2 animate-spin" /> : null}
            Save Changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditProfileModal;
