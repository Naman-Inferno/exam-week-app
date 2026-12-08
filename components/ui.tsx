import Link from "next/link";
import { ButtonHTMLAttributes, ReactNode } from "react";
import { ExamColor, PriorityLevel, TopicStatus } from "@/lib/types";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`rounded-3xl border border-outline-variant/50 bg-surface p-5 shadow-xs sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}

type Variant = "primary" | "soft" | "ghost" | "danger";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-sage-600 text-on-primary hover:opacity-90",
  soft: "bg-sage-100 text-sage-700 hover:bg-sage-200",
  ghost: "bg-transparent text-ink-soft hover:bg-surface-low",
  danger: "bg-peach-100 text-peach-700 hover:bg-peach-200",
};
export const btnClass = (variant: Variant = "soft", size: "sm" | "md" = "md") =>
  `inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
    size === "sm" ? "px-3.5 py-2 text-sm" : "px-5 py-2.5 text-sm"
  } ${VARIANTS[variant]}`;

export function Button({
  variant = "soft",
  size = "md",
  className = "",
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" }) {
  return <button type="button" className={`${btnClass(variant, size)} ${className}`} {...p} />;
}

export function LinkButton({
  href,
  children,
  variant = "soft",
  size = "md",
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: "sm" | "md";
}) {
  return (
    <Link href={href} className={btnClass(variant, size)}>
      {children}
    </Link>
  );
}

export const PRIORITY_META: Record<PriorityLevel, { label: string; cls: string }> = {
  high: { label: "High", cls: "bg-peach-100 text-peach-700" },
  medium: { label: "Medium", cls: "bg-butter-100 text-butter-700" },
  low: { label: "Low", cls: "bg-mist-100 text-mist-700" },
};

export const EXAM_COLOR_META: Record<ExamColor, { label: string; chip: string; bar: string; border: string }> = {
  sage: { label: "Sage", chip: "bg-sage-100 text-sage-700", bar: "bg-sage-400", border: "border-sage-200" },
  peach: { label: "Peach", chip: "bg-peach-100 text-peach-700", bar: "bg-peach-200", border: "border-peach-200" },
  mist: { label: "Mist", chip: "bg-mist-100 text-mist-700", bar: "bg-mist-700", border: "border-mist-100" },
  butter: { label: "Butter", chip: "bg-butter-100 text-butter-700", bar: "bg-butter-700", border: "border-butter-100" },
  lilac: { label: "Lilac", chip: "bg-lilac-100 text-lilac-700", bar: "bg-lilac-700", border: "border-lilac-100" },
};

export const TOPIC_STATUS_META: Record<TopicStatus, { label: string; cls: string }> = {
  not_started: { label: "Not started", cls: "bg-sage-50 text-ink-soft" },
  learning: { label: "Learning", cls: "bg-butter-100 text-butter-700" },
  revised: { label: "Revised", cls: "bg-mist-100 text-mist-700" },
  confident: { label: "Confident", cls: "bg-sage-100 text-sage-700" },
};

export function Chip({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}>{children}</span>;
}

export function PriorityChip({ level }: { level: PriorityLevel }) {
  const m = PRIORITY_META[level];
  return <Chip className={m.cls}>{m.label}</Chip>;
}

export function EmptyState({
  emoji,
  title,
  text,
  action,
}: {
  emoji: string;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-sage-50 px-6 py-9 text-center">
      <span className="text-3xl" aria-hidden>
        {emoji}
      </span>
      <h3 className="mt-2 font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-soft">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-peach-700">{eyebrow}</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-ink-soft">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function ProgressRing({ percent, size = 120 }: { percent: number; size?: number }) {
  const r = 46,
    c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={`${percent}% complete`}>
      <svg viewBox="0 0 108 108" className="-rotate-90" width={size} height={size}>
        <circle cx="54" cy="54" r={r} fill="none" strokeWidth="10" className="stroke-sage-100" />
        <circle
          cx="54"
          cy="54"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          className="stroke-sage-600 transition-[stroke-dashoffset] duration-500"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - percent / 100)}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold">{percent}%</span>
    </div>
  );
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-ink-soft">{label}</span>
        <span className="font-medium">
          {value}/{max}
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-sage-100">
        <div className="h-full rounded-full bg-sage-400 transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
