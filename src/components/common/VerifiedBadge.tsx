import { ShieldCheck, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props { status?: string | null; reasons?: string[] | null; className?: string; compact?: boolean }

/** Authenticity indicator for stories, events and live sessions. Status is computed by the backend. */
const VerifiedBadge = ({ status, reasons, className, compact }: Props) => {
  const ok = status === "verified";
  const title = ok ? "Verified: captured live, at the right place and time, by its real author" : (reasons?.length ? reasons.join(" · ") : "Not verified");
  return (
    <span title={title} className={cn("inline-flex items-center gap-1 rounded-full text-[10px] font-bold px-2 py-0.5",
      ok ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground", className)}>
      {ok ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />}
      {!compact && (ok ? "Verified" : "Unverified")}
    </span>
  );
};
export default VerifiedBadge;
