import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Loader2, Flag } from "lucide-react";
import { toast } from "sonner";
import { reportContent } from "@/services/factCheckApi";

const REASONS = [
  "Misinformation",
  "Harassment or hate",
  "Violence",
  "Spam",
  "Sexual or inappropriate",
  "Other",
];

interface Props {
  contentType: "post" | "clip" | "comment" | "profile";
  contentId: string;
  trigger?: React.ReactNode;
}

const ReportDialog = ({ contentType, contentId, trigger }: Props) => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await reportContent({ contentType, contentId, reason, details });
      toast.success("Report submitted. Thanks for keeping Filos safe.");
      setOpen(false);
      setDetails("");
    } catch (e: any) {
      toast.error(e?.message || "Failed to submit report");
    } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <button className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition">
            <Flag size={12} /> Report
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Report {contentType}</DialogTitle>
          <DialogDescription>Tell us what's wrong. Our moderators review every report.</DialogDescription>
        </DialogHeader>
        <RadioGroup value={reason} onValueChange={setReason} className="space-y-1.5">
          {REASONS.map(r => (
            <div key={r} className="flex items-center gap-2">
              <RadioGroupItem value={r} id={r} />
              <Label htmlFor={r} className="text-sm font-normal cursor-pointer">{r}</Label>
            </div>
          ))}
        </RadioGroup>
        <Textarea
          placeholder="Optional details…"
          value={details}
          onChange={e => setDetails(e.target.value)}
          maxLength={500}
          className="resize-none"
          rows={3}
        />
        <Button onClick={submit} disabled={busy} className="w-full">
          {busy ? <Loader2 className="animate-spin" size={16} /> : "Submit report"}
        </Button>
      </DialogContent>
    </Dialog>
  );
};

export default ReportDialog;