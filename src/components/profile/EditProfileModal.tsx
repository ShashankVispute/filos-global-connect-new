import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Camera, Loader2, ImagePlus, Globe, Music, Tv, Lock, Link2, X } from "lucide-react";
import MusicSearchPicker from "@/components/common/MusicSearchPicker";
import MovieSearchPicker from "@/components/common/MovieSearchPicker";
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

const GENDER_OPTIONS = ["Female", "Male", "Non-binary", "Prefer not to say"];
const RELATIONSHIP_OPTIONS = ["Single", "Taken", "It's complicated", "Prefer not to say"];

const GroupLabel = ({ label }: { label: string }) => (
  <p className="px-1 mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
    {label}
  </p>
);

const FieldRow = ({
  label,
  htmlFor,
  children,
  hint,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
  hint?: React.ReactNode;
}) => (
  <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4">
    <label
      htmlFor={htmlFor}
      className="text-sm font-medium text-foreground sm:w-32 shrink-0 flex items-center gap-1.5"
    >
      {label}
    </label>
    <div className="flex-1 min-w-0">
      {children}
      {hint}
    </div>
  </div>
);

const EditProfileModal = ({ open, onOpenChange, profile, onSave }: EditProfileModalProps) => {
  const { toast } = useToast();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [showAvatarUrlInput, setShowAvatarUrlInput] = useState(false);
  const [showMusicPicker, setShowMusicPicker] = useState(false);
  const [showMoviePicker, setShowMoviePicker] = useState(false);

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
    isPrivate: false,
  });

  useEffect(() => {
    if (!open) return;
    setShowAvatarUrlInput(false);
    setShowMusicPicker(false);
    setShowMoviePicker(false);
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
      isPrivate: !!profile.is_private,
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
      (url) => { setFormData((p) => ({ ...p, avatarUrl: url })); setUploadingAvatar(false); toast({ title: "Profile photo updated" }); },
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
        is_private: formData.isPrivate,
        ...(formData.coverUrl ? { cover_url: formData.coverUrl.trim() } : {}),
      } as any);
      toast({ title: "Profile updated", description: "Your changes are now live." });
      onOpenChange(false);
    } catch {
      toast({ title: "Save failed", description: "Could not update profile.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const set = (key: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setFormData((p) => ({ ...p, [key]: e.target.value }));

  const cleanInputClass =
    "border-0 bg-transparent px-0 h-8 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 text-sm placeholder:text-muted-foreground/60";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-lg p-0 max-h-[92vh] overflow-hidden flex flex-col gap-0 rounded-2xl border-border/60">
        <DialogHeader className="px-5 py-4 border-b border-border/60 shrink-0 text-center sm:text-center">
          <DialogTitle className="text-base font-semibold tracking-tight">Edit profile</DialogTitle>
          <DialogDescription className="sr-only">
            Update your profile photo, bio, links, and personal details
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-y-auto flex-1 min-h-0 px-4 sm:px-5 py-5 space-y-6">
          {/* ── Instagram-style Avatar & Cover Hero ─────────────── */}
          <div className="flex flex-col items-center">
            {/* Optional Cover Banner */}
            <div
              onClick={() => coverInputRef.current?.click()}
              className="w-full h-24 rounded-2xl overflow-hidden relative cursor-pointer group bg-gradient-to-r from-primary/15 via-fuchsia-500/10 to-sky-500/15 border border-border/50"
            >
              {formData.coverUrl ? (
                <img src={formData.coverUrl} alt="Cover" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground/70 text-xs gap-1.5">
                  <ImagePlus size={15} />
                  <span>Add cover banner</span>
                </div>
              )}
              <button
                type="button"
                className="absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-white text-[11px] font-medium flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity"
              >
                {uploadingCover ? <Loader2 size={12} className="animate-spin" /> : <Camera size={12} />}
                <span>{formData.coverUrl ? "Edit cover" : "Cover"}</span>
              </button>
              <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={handleCoverChange} />
            </div>

            {/* Centered Avatar overlapping cover */}
            <div className="-mt-10 relative z-10 flex flex-col items-center">
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="relative group rounded-full focus:outline-none"
                aria-label="Change profile photo"
              >
                <div className="w-20 h-20 rounded-full ring-4 ring-background overflow-hidden bg-muted shadow-md">
                  <img
                    src={formData.avatarUrl || "/placeholder.svg"}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  {uploadingAvatar ? (
                    <Loader2 size={18} className="text-white animate-spin" />
                  ) : (
                    <Camera size={18} className="text-white" />
                  )}
                </div>
                <span className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-primary text-primary-foreground ring-2 ring-background flex items-center justify-center shadow-sm">
                  {uploadingAvatar ? <Loader2 size={11} className="animate-spin" /> : <Camera size={11} />}
                </span>
              </button>
              <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />

              <div className="mt-2.5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="text-xs font-semibold text-primary hover:opacity-80 transition-opacity"
                >
                  Edit picture
                </button>
                <span className="text-muted-foreground/40 text-xs">•</span>
                <button
                  type="button"
                  onClick={() => setShowAvatarUrlInput((v) => !v)}
                  className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                >
                  <Link2 size={11} />
                  {showAvatarUrlInput ? "Hide URL" : "Paste URL"}
                </button>
              </div>

              {showAvatarUrlInput && (
                <div className="mt-2.5 w-full max-w-xs">
                  <Input
                    value={formData.avatarUrl}
                    onChange={set("avatarUrl")}
                    placeholder="https://example.com/avatar.jpg"
                    className="h-8 text-xs rounded-xl bg-secondary/50 border-border/50"
                  />
                </div>
              )}
            </div>
          </div>

          {/* ── Public Profile Card ────────────────────────────── */}
          <div>
            <GroupLabel label="Public profile" />
            <div className="rounded-2xl bg-secondary/35 border border-border/50 divide-y divide-border/50 overflow-hidden">
              <FieldRow label="Name" htmlFor="displayName">
                <Input
                  id="displayName"
                  value={formData.displayName}
                  onChange={set("displayName")}
                  placeholder="Your name"
                  className={cleanInputClass}
                />
              </FieldRow>

              <FieldRow
                label="Username"
                htmlFor="username"
                hint={
                  <p className="text-[11px] text-muted-foreground/80 mt-0.5">
                    Username cannot be changed right now
                  </p>
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-muted-foreground truncate">@{formData.username}</span>
                  <Lock size={13} className="text-muted-foreground/60 shrink-0" />
                </div>
              </FieldRow>

              <FieldRow
                label="Bio"
                htmlFor="bio"
                hint={
                  <div className="flex justify-end mt-1">
                    <span className="text-[11px] text-muted-foreground">{formData.bio.length}/200</span>
                  </div>
                }
              >
                <Textarea
                  id="bio"
                  value={formData.bio}
                  onChange={(e) => setFormData((p) => ({ ...p, bio: e.target.value }))}
                  placeholder="Write a short bio..."
                  rows={3}
                  maxLength={200}
                  className="border-0 bg-transparent px-0 py-0.5 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 text-sm resize-none min-h-[60px] placeholder:text-muted-foreground/60"
                />
              </FieldRow>

              <FieldRow label="Website" htmlFor="website">
                <div className="flex items-center gap-2">
                  <Globe size={14} className="text-muted-foreground shrink-0" />
                  <Input
                    id="website"
                    value={formData.website}
                    onChange={set("website")}
                    placeholder="https://yoursite.com"
                    type="url"
                    className={cleanInputClass}
                  />
                </div>
              </FieldRow>

              <div className="px-4 py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <Lock size={14} className="text-muted-foreground shrink-0" />
                    <span>Private account</span>
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Only your followers can see your posts, clips, thoughts, and stories.
                  </p>
                </div>
                <Switch
                  checked={formData.isPrivate}
                  onCheckedChange={(checked) => setFormData((p) => ({ ...p, isPrivate: checked }))}
                  aria-label="Private account"
                />
              </div>
            </div>
          </div>

          {/* ── Now Playing & Watching ─────────────────────────── */}
          <div>
            <GroupLabel label="Profile highlights" />

            <div className="rounded-2xl bg-secondary/35 border border-border/50 divide-y divide-border/50 overflow-hidden">
              <div className="px-4 py-3 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {formData.listeningCover ? (
                      <img
                        src={formData.listeningCover}
                        alt={formData.listeningTitle || "Song cover"}
                        className="w-10 h-10 rounded-lg object-cover shrink-0 bg-muted"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <Music size={16} className="text-primary" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {formData.listeningTitle || "Add music to your profile"}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {formData.listeningArtist || "Search and select a song"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {formData.listeningTitle && (
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((p) => ({
                            ...p,
                            listeningTitle: "",
                            listeningArtist: "",
                            listeningCover: "",
                          }))
                        }
                        className="p-1.5 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        aria-label="Remove song"
                      >
                        <X size={14} />
                      </button>
                    )}
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="h-8 rounded-xl text-xs font-medium"
                      onClick={() => setShowMusicPicker((v) => !v)}
                    >
                      {showMusicPicker ? "Close" : formData.listeningTitle ? "Change" : "Choose"}
                    </Button>
                  </div>
                </div>

                {showMusicPicker && (
                  <div className="pt-2 border-t border-border/50">
                    <MusicSearchPicker
                      selectedTitle={formData.listeningTitle}
                      selectedArtist={formData.listeningArtist}
                      onSelect={(track) => {
                        setFormData((p) => ({
                          ...p,
                          listeningTitle: track.title,
                          listeningArtist: track.artist,
                          listeningCover: track.coverUrl,
                        }));
                        setShowMusicPicker(false);
                      }}
                      onClear={() => {
                        setFormData((p) => ({
                          ...p,
                          listeningTitle: "",
                          listeningArtist: "",
                          listeningCover: "",
                        }));
                        setShowMusicPicker(false);
                      }}
                      maxHeightClass="max-h-52"
                    />
                  </div>
                )}
              </div>

              <div className="px-4 py-3 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {formData.watchingCover ? (
                      <img
                        src={formData.watchingCover}
                        alt={formData.watching || "Movie poster"}
                        className="w-10 h-12 rounded-lg object-cover shrink-0 bg-muted"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <Tv size={16} className="text-primary" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {formData.watching || "Add what you're watching"}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {formData.watching ? "Currently watching" : "Search movies or TV shows"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {formData.watching && (
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((p) => ({
                            ...p,
                            watching: "",
                            watchingCover: "",
                          }))
                        }
                        className="p-1.5 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        aria-label="Remove movie"
                      >
                        <X size={14} />
                      </button>
                    )}
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="h-8 rounded-xl text-xs font-medium"
                      onClick={() => setShowMoviePicker((v) => !v)}
                    >
                      {showMoviePicker ? "Close" : formData.watching ? "Change" : "Choose"}
                    </Button>
                  </div>
                </div>

                {showMoviePicker && (
                  <div className="pt-2 border-t border-border/50">
                    <MovieSearchPicker
                      selectedTitle={formData.watching}
                      onSelect={(movie) => {
                        setFormData((p) => ({
                          ...p,
                          watching: movie.title,
                          watchingCover: movie.coverUrl,
                        }));
                        setShowMoviePicker(false);
                      }}
                      onClear={() => {
                        setFormData((p) => ({
                          ...p,
                          watching: "",
                          watchingCover: "",
                        }));
                        setShowMoviePicker(false);
                      }}
                      maxHeightClass="max-h-52"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ── Personal Information ───────────────────────────── */}
          <div>
            <GroupLabel label="Personal information" />
            <div className="rounded-2xl bg-secondary/35 border border-border/50 divide-y divide-border/50 overflow-hidden">
              <FieldRow label="Gender" htmlFor="gender">
                <Select
                  value={formData.gender || "__none"}
                  onValueChange={(v) => setFormData((p) => ({ ...p, gender: v === "__none" ? "" : v }))}
                >
                  <SelectTrigger
                    id="gender"
                    className="border-0 bg-transparent px-0 h-8 shadow-none focus:ring-0 focus:ring-offset-0 text-sm"
                  >
                    <SelectValue placeholder="Not set" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Not set</SelectItem>
                    {GENDER_OPTIONS.map((o) => (
                      <SelectItem key={o} value={o.toLowerCase()}>
                        {o}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FieldRow>

              <FieldRow label="Relationship" htmlFor="relationshipStatus">
                <Select
                  value={formData.relationshipStatus || "__none"}
                  onValueChange={(v) => setFormData((p) => ({ ...p, relationshipStatus: v === "__none" ? "" : v }))}
                >
                  <SelectTrigger
                    id="relationshipStatus"
                    className="border-0 bg-transparent px-0 h-8 shadow-none focus:ring-0 focus:ring-offset-0 text-sm"
                  >
                    <SelectValue placeholder="Not set" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Not set</SelectItem>
                    {RELATIONSHIP_OPTIONS.map((o) => (
                      <SelectItem key={o} value={o.toLowerCase()}>
                        {o}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FieldRow>

              <FieldRow label="Birthday" htmlFor="birthday">
                <Input
                  id="birthday"
                  type="date"
                  value={formData.birthday}
                  onChange={set("birthday")}
                  className={cleanInputClass}
                />
              </FieldRow>

              <FieldRow label="Age" htmlFor="age">
                <Input
                  id="age"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={120}
                  value={formData.age}
                  onChange={set("age")}
                  placeholder="26"
                  className={cleanInputClass}
                />
              </FieldRow>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="border-t border-border/60 px-5 py-3.5 flex gap-3 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 shrink-0">
          <Button variant="outline" className="flex-1 rounded-xl h-10" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button className="flex-1 rounded-xl h-10 font-semibold" onClick={handleSave} disabled={!canSave}>
            {saving ? <Loader2 size={14} className="mr-2 animate-spin" /> : null}
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditProfileModal;
