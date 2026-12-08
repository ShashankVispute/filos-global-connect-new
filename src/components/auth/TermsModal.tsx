import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ShieldCheck, Camera, MapPin, Database, Sparkles, Lock, FileText, Mic, HardDrive, Scale } from "lucide-react";
import { cn } from "@/lib/utils";

interface TermsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type PolicyTab = "terms" | "privacy" | "permissions";

const TermsModal = ({ open, onOpenChange }: TermsModalProps) => {
  const [tab, setTab] = useState<PolicyTab>("terms");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[88vh] overflow-hidden flex flex-col rounded-2xl p-0 gap-0">
        <DialogHeader className="px-5 pt-5 pb-3 border-b border-border/60 shrink-0">
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <ShieldCheck size={18} className="text-primary" />
            Terms, Privacy &amp; Permissions
          </DialogTitle>
          <DialogDescription className="text-xs">
            Effective {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })} · Filos Global Connect
          </DialogDescription>

          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-secondary/60 mt-3">
            {(
              [
                { id: "terms", label: "Terms of Use" },
                { id: "privacy", label: "Privacy Policy" },
                { id: "permissions", label: "Permissions" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "py-1.5 rounded-lg text-xs font-semibold transition-all",
                  tab === t.id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </DialogHeader>

        <div className="overflow-y-auto flex-1 min-h-0 px-5 py-4 space-y-3.5 text-xs leading-relaxed text-muted-foreground">
          {tab === "terms" && (
            <>
              <section className="p-3.5 rounded-xl bg-secondary/35 border border-border/50 space-y-1.5">
                <h4 className="font-semibold text-foreground flex items-center gap-1.5">
                  <Scale size={14} className="text-primary" />
                  1. Eligibility &amp; Your Account
                </h4>
                <ul className="list-disc pl-4 space-y-1">
                  <li>You must be at least <strong>13 years old</strong> (or the minimum legal age in your country) to create a Filos account.</li>
                  <li>You are responsible for keeping your login credentials secure and for all activity under your account.</li>
                  <li>You agree to provide accurate signup information and not impersonate another person, brand, or organization.</li>
                </ul>
              </section>

              <section className="p-3.5 rounded-xl bg-secondary/35 border border-border/50 space-y-1.5">
                <h4 className="font-semibold text-foreground flex items-center gap-1.5">
                  <FileText size={14} className="text-primary" />
                  2. Content Ownership &amp; License
                </h4>
                <ul className="list-disc pl-4 space-y-1">
                  <li><strong>You own your content:</strong> You retain full ownership of the photos, Clips, Thoughts, Stories, Live Drops, and comments you post.</li>
                  <li><strong>Hosting license:</strong> By posting on Filos, you grant us a limited, non-exclusive, royalty-free license to store, format, and display your content solely to operate the service according to your chosen privacy settings (Public, Private, or Event-only).</li>
                  <li>This license ends when you delete your content or delete your account.</li>
                </ul>
              </section>

              <section className="p-3.5 rounded-xl bg-secondary/35 border border-border/50 space-y-1.5">
                <h4 className="font-semibold text-foreground flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-primary" />
                  3. Community Standards &amp; Prohibited Use
                </h4>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Do not post illegal content, hate speech, harassment, non-consensual intimate media, graphic violence, or spam.</li>
                  <li>Do not attempt to bypass authentication, scrape private profiles, probe endpoints, or overload the platform with automated bots.</li>
                  <li>We may remove violating content or suspend/terminate accounts that breach these Terms.</li>
                </ul>
              </section>

              <section className="p-3.5 rounded-xl bg-secondary/35 border border-border/50 space-y-1.5">
                <h4 className="font-semibold text-foreground flex items-center gap-1.5">
                  <Sparkles size={14} className="text-primary" />
                  4. AI Features &amp; Fair-Use Limits
                </h4>
                <ul className="list-disc pl-4 space-y-1">
                  <li><strong>AI Friend (Aria)</strong> and <strong>AI Fact-Check</strong> are limited to <strong>5 messages/checks per day</strong> per account with response token caps.</li>
                  <li>AI outputs are informational only and should not be treated as legal, medical, financial, or emergency advice.</li>
                </ul>
              </section>
            </>
          )}

          {tab === "privacy" && (
            <>
              <section className="p-3.5 rounded-xl bg-secondary/35 border border-border/50 space-y-1.5">
                <h4 className="font-semibold text-foreground flex items-center gap-1.5">
                  <Database size={14} className="text-primary" />
                  1. Information We Collect
                </h4>
                <ul className="list-disc pl-4 space-y-1">
                  <li><strong>Account Data:</strong> Full name, unique username, email address, and (if using Google Sign-In) your Google display name, email, and profile picture.</li>
                  <li><strong>Optional Profile Details:</strong> Bio, website link, age, birthday, gender, relationship status, cover photo, currently listening/watching selections, and concert memories.</li>
                  <li><strong>User Content &amp; Interactions:</strong> Posts, Clips, Thoughts, Stories (including music clips, drawings, text overlays, and location tags), Live Drops, likes, comments, saves, follows, blocks, and reports.</li>
                </ul>
              </section>

              <section className="p-3.5 rounded-xl bg-secondary/35 border border-border/50 space-y-1.5">
                <h4 className="font-semibold text-foreground flex items-center gap-1.5">
                  <Sparkles size={14} className="text-primary" />
                  2. How We Use Your Information &amp; Feed Ranking
                </h4>
                <ul className="list-disc pl-4 space-y-1">
                  <li>To authenticate your account, deliver your feed, and enforce follow/block/privacy rules at the database level.</li>
                  <li><strong>Neutral Personalization:</strong> Likes, shares, genres/interests, and category watchtime personalize your Posts and Clips feed. <strong>We never use political or religious signals</strong> to profile or bias your feed.</li>
                  <li><strong>Direct Messages:</strong> Messages are encrypted in your browser (256-bit AES-GCM) and restricted to conversation participants.</li>
                </ul>
              </section>

              <section className="p-3.5 rounded-xl bg-secondary/35 border border-border/50 space-y-1.5">
                <h4 className="font-semibold text-foreground flex items-center gap-1.5">
                  <Lock size={14} className="text-primary" />
                  3. Private Accounts &amp; Data Retention
                </h4>
                <ul className="list-disc pl-4 space-y-1">
                  <li><strong>Public vs. Private:</strong> You can switch between Public and Private anytime in Edit Profile or Settings → Privacy &amp; Security. Private accounts&apos; posts, Clips, Thoughts, and Stories are inaccessible to non-followers.</li>
                  <li><strong>Stories:</strong> Stories automatically expire after <strong>24 hours</strong>, and you can delete any Story or Post at any time.</li>
                </ul>
              </section>

              <section className="p-3.5 rounded-xl bg-secondary/35 border border-border/50 space-y-1.5">
                <h4 className="font-semibold text-foreground">4. Service Providers &amp; External Lookups</h4>
                <ul className="list-disc pl-4 space-y-1">
                  <li><strong>Backend &amp; Storage:</strong> Supabase (authentication, Postgres database, and media storage).</li>
                  <li><strong>AI Processing:</strong> Prompts sent to AI Friend or Fact-Check are transmitted solely to generate your reply or verdict.</li>
                  <li><strong>Media &amp; Place Search:</strong> Music/movie searches query iTunes Search, and Story location lookups query OpenStreetMap Nominatim only when you search or tap &quot;Use current location&quot;.</li>
                </ul>
              </section>
            </>
          )}

          {tab === "permissions" && (
            <>
              <p className="text-xs text-muted-foreground">
                Filos requests device permissions <strong>only when you actively use a feature</strong>. You can deny or revoke any permission anytime in your browser or device settings.
              </p>

              <section className="p-3.5 rounded-xl bg-secondary/35 border border-border/50 space-y-1.5">
                <h4 className="font-semibold text-foreground flex items-center gap-1.5">
                  <Camera size={14} className="text-primary" />
                  Camera Permission
                </h4>
                <p>
                  Used only when you take an in-app Story photo, record a video Clip, or start a Live video room. Gallery uploads do not require live camera access.
                </p>
              </section>

              <section className="p-3.5 rounded-xl bg-secondary/35 border border-border/50 space-y-1.5">
                <h4 className="font-semibold text-foreground flex items-center gap-1.5">
                  <Mic size={14} className="text-primary" />
                  Microphone Permission
                </h4>
                <p>
                  Used only when you record audio for a video Clip, record a voice note in a Live Drop, or speak in a Live room.
                </p>
              </section>

              <section className="p-3.5 rounded-xl bg-secondary/35 border border-border/50 space-y-1.5">
                <h4 className="font-semibold text-foreground flex items-center gap-1.5">
                  <MapPin size={14} className="text-primary" />
                  Location (GPS) Permission
                </h4>
                <p>
                  Used only when you tap <strong>Use current location</strong> for a Story location sticker, verify an in-app event Story, or create/discover nearby Live Drops. We do not track background location.
                </p>
              </section>

              <section className="p-3.5 rounded-xl bg-secondary/35 border border-border/50 space-y-1.5">
                <h4 className="font-semibold text-foreground flex items-center gap-1.5">
                  <HardDrive size={14} className="text-primary" />
                  Photos, Media &amp; Local Storage
                </h4>
                <ul className="list-disc pl-4 space-y-1">
                  <li><strong>File Picker:</strong> Reads only the specific image or video files you choose to upload (avatars, covers, posts, stories, clips) or saves clips you choose to download.</li>
                  <li><strong>Browser Storage:</strong> Stores your auth session, UI theme, Kids Mode preference, concert tickets, and local category watchtime affinity.</li>
                </ul>
              </section>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TermsModal;
