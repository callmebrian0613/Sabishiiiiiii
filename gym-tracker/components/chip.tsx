type Tone = "neutral" | "primary" | "success" | "warning" | "pending" | "danger";

const TONE: Record<Tone, string> = {
  neutral: "bg-gray-50 text-gray-700",
  primary: "bg-primary-50 text-primary",
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
  pending: "bg-pending-bg text-pending",
  danger: "bg-danger-bg text-danger",
};

/** Status chip theo design-system.md. */
export function Chip({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${TONE[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
