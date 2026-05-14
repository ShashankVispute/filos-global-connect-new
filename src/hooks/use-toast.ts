// Compat shim: routes the legacy useToast/toast API to sonner so all
// existing call sites keep working with a single, reliable toaster.
import { toast as sonnerToast } from "sonner";
import type { ReactNode } from "react";

type LegacyToastInput = {
  title?: ReactNode;
  description?: ReactNode;
  variant?: "default" | "destructive" | "success";
  duration?: number;
  action?: any;
};

function toLabel(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  // Best-effort for ReactNode — sonner accepts ReactNode for description but
  // the title slot is safest as a string.
  return String(node as any);
}

function toastFn(input: LegacyToastInput | string) {
  if (typeof input === "string") {
    const id = sonnerToast(input);
    return { id: String(id), dismiss: () => sonnerToast.dismiss(id), update: () => {} };
  }
  const { title, description, variant, duration } = input;
  const opts: any = { description, duration };
  let id;
  if (variant === "destructive") {
    id = sonnerToast.error(toLabel(title) || "Something went wrong", opts);
  } else if (variant === "success") {
    id = sonnerToast.success(toLabel(title) || "Success", opts);
  } else {
    id = sonnerToast(toLabel(title) || (typeof description === "string" ? description : ""), opts);
  }
  return { id: String(id), dismiss: () => sonnerToast.dismiss(id), update: () => {} };
}

export function useToast() {
  return { toast: toastFn, dismiss: (id?: string) => sonnerToast.dismiss(id), toasts: [] as any[] };
}

export const toast = toastFn;
