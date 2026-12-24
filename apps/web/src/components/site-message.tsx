import type { ReactNode } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";

type Variant = "info" | "success" | "caution" | "error";

const ICONS = {
  info: Info,
  success: CheckCircle2,
  caution: AlertTriangle,
  error: AlertCircle,
} as const;

export function SiteMessage({
  variant = "info",
  children,
  className = "",
  live,
}: {
  variant?: Variant;
  children: ReactNode;
  className?: string;
  live?: "polite" | "assertive";
}) {
  const Icon = ICONS[variant];
  const role = variant === "error" ? "alert" : "status";
  return (
    <div
      className={`msg msg-${variant} ${className}`.trim()}
      role={role}
      aria-live={live ?? (variant === "error" ? "assertive" : "polite")}
    >
      <Icon className="msg-icon" size={18} aria-hidden="true" />
      <div className="msg-body">{children}</div>
    </div>
  );
}
