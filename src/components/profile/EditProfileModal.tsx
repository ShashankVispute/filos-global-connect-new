import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Camera, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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

const EditProfileModal = ({ open, onOpenChange, profile, onSave }: EditProfileModalProps) => {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [formData, setFormData] = useState({
    displayName: "",
    bio: "",
    age: "",
    birthday: "",
    gender: "",
    relationshipStatus: "",
    avatarUrl: "",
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
      bio: profile.bio || "",
      age: profile.age ? String(profile.age) : "",
      birthday: profile.birthday || "",
      gender: profile.gender || "",
      relationshipStatus: profile.relationship_status || "",
      avatarUrl: profile.avatar_url || "",
      watching: profile.currently_watching || "",
      watchingCover: profile.currently_watching_cover || "",
      listeningTitle: profile.currently_listening_title || "",
      listeningArtist: profile.currently_listening_artist || "",
      listeningCover: profile.currently_listening_cover || "",
    });
  }, [open, profile]);

  const canSave = useMemo(() => formData.displayName.trim().length > 0 && !saving && !uploadingAvatar, [formData.displayName, saving, uploadingAvatar]);

  const uploadAvatar = async (file: File) => {
    setUploadingAvatar(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const objectPath = `avatars/${profile.id}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("media").upload(objectPath, file, {
        cacheControl: "3600",
        upsert: true,
      });
      if (error) throw error;
      const { data } = supabase.storage.from("media").getPublicUrl(objectPath);
      setFormData((prev) => ({ ...prev, avatarUrl: data.publicUrl }));
      toast({ title: "Avatar uploaded", description: "Profile image updated." });
    } catch {
      toast({ title: "Upload failed", description: "Could not upload avatar.", variant: "destructive" });
    } finally {
      setUploadingAvatar(false);
    }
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
        currently_watching: formData.watching.trim() || null,
        currently_watching_cover: formData.watchingCover.trim() || null,
        currently_listening_title: formData.listeningTitle.trim() || null,
        currently_listening_artist: formData.listeningArtist.trim() || null,
        currently_listening_cover: formData.listeningCover.trim() || null,
      });
      toast({
        title: "Profile updated",
        description: "Your changes are now live.",
      });
      onOpenChange(false);
    } catch {
      toast({ title: "Save failed", description: "Could not update profile.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-xl md:max-w-2xl p-0 max-h-[92vh] overflow-hidden flex flex-col">
        <DialogHeader className="px-4 sm:px-6 pt-5 pb-3 border-b">
          <DialogTitle className="text-base sm:text-lg">Edit Profile</DialogTitle>
          <DialogDescription>
            Clean up your public card details and media in one place.
          </DialogDescription>
        </DialogHeader>
        
        <div className="px-4 sm:px-6 py-4 space-y-6 overflow-y-auto flex-1 min-h-0">
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Identity</h3>
            <div className="flex items-center gap-4">
              <label className="relative group cursor-pointer shrink-0">
                <img
                  src={formData.avatarUrl || "/placeholder.svg"}
                  alt="Profile"
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-4 border-primary/20 group-hover:border-primary/50 transition-all"
                />
                <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  {uploadingAvatar ? <Loader2 size={20} className="text-white animate-spin" /> : <Camera size={20} className="text-white" />}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadAvatar(file);
                  }}
                />
              </label>

              <div className="space-y-2 flex-1 min-w-0">
                <Label htmlFor="avatarUrl">Avatar URL</Label>
                <Input
                  id="avatarUrl"
                  value={formData.avatarUrl}
                  onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                  placeholder="https://..."
                />
                <p className="text-xs text-muted-foreground">Tap photo to upload, or paste a URL.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="displayName">Display Name</Label>
                <Input
                  id="displayName"
                  value={formData.displayName}
                  onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                  placeholder="Your display name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="age">Age</Label>
                <Input
                  id="age"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={120}
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  placeholder="26"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="birthday">Birthday</Label>
                <Input
                  id="birthday"
                  type="date"
                  value={formData.birthday}
                  onChange={(e) => setFormData({ ...formData, birthday: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="gender">Gender</Label>
                <Select
                  value={formData.gender || "__none"}
                  onValueChange={(value) => setFormData({ ...formData, gender: value === "__none" ? "" : value })}
                >
                  <SelectTrigger id="gender">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Not set</SelectItem>
                    {GENDER_OPTIONS.map((option) => (
                      <SelectItem key={option} value={option}>{option}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="relationshipStatus">Relationship</Label>
                <Select
                  value={formData.relationshipStatus || "__none"}
                  onValueChange={(value) => setFormData({ ...formData, relationshipStatus: value === "__none" ? "" : value })}
                >
                  <SelectTrigger id="relationshipStatus">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Not set</SelectItem>
                    {RELATIONSHIP_OPTIONS.map((option) => (
                      <SelectItem key={option} value={option}>{option}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">About</h3>
            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                placeholder="Tell us about yourself"
                rows={4}
              />
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Currently</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="listeningTitle">Listening Title</Label>
                <Input
                  id="listeningTitle"
                  value={formData.listeningTitle}
                  onChange={(e) => setFormData({ ...formData, listeningTitle: e.target.value })}
                  placeholder="Like That"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="listeningArtist">Listening Artist</Label>
                <Input
                  id="listeningArtist"
                  value={formData.listeningArtist}
                  onChange={(e) => setFormData({ ...formData, listeningArtist: e.target.value })}
                  placeholder="Future"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="listeningCover">Listening Cover URL</Label>
                <Input
                  id="listeningCover"
                  value={formData.listeningCover}
                  onChange={(e) => setFormData({ ...formData, listeningCover: e.target.value })}
                  placeholder="https://..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="watching">Watching</Label>
                <Input
                  id="watching"
                  value={formData.watching}
                  onChange={(e) => setFormData({ ...formData, watching: e.target.value })}
                  placeholder="Dune: Part 2"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="watchingCover">Watching Cover URL</Label>
                <Input
                  id="watchingCover"
                  value={formData.watchingCover}
                  onChange={(e) => setFormData({ ...formData, watchingCover: e.target.value })}
                  placeholder="https://..."
                />
              </div>
            </div>
          </section>
        </div>

        <div className="border-t p-4 sm:px-6 flex gap-3 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 shrink-0">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            className="flex-1"
            onClick={handleSave}
            disabled={!canSave}
          >
            {saving ? <Loader2 size={14} className="mr-2 animate-spin" /> : null}
            Save Changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditProfileModal;
