import { useEffect, useRef, useState } from "react";
import { courseTheme, formatBytes, initials } from "../lib/format";
import { useCourseColor } from "../context/CoursesContext";
import { subjectIcon } from "../lib/subject";

// ---------- Icons (24px outline set) ----------
const ICONS = {
  back: "M19 12H5M12 19l-7-7 7-7",
  plus: "M12 5v14M5 12h14",
  send: "m22 2-7 20-4-9-9-4zM22 2 11 13",
  download: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
  upload: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12",
  file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8",
  clipboard: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 2h6v4H9zM9 12h6M9 16h6",
  megaphone: "m3 11 18-5v12L3 14v-3zM11.6 16.8a3 3 0 1 1-5.8-1.6",
  users: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  check: "m5 12.5 4.5 4.5L19 7.5",
  eye: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  eyeoff: "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22",
  copy: "M9 9h11v11H9zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1",
  sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42",
  moon: "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
  x: "M18 6 6 18M6 6l12 12",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  chevdown: "m6 9 6 6 6-6",
  alert: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8v5M12 16.5h.01",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5h.01",
  book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z",
  more: "M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM19 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM5 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  edit: "M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z",
  archive: "M21 8v13H3V8M1 3h22v5H1zM10 12h4",
  restore: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5",
  chart: "M18 20V10M12 20V4M6 20v-6",
  message: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  todo: "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11",
  lock: "M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zM7 11V7a5 5 0 0 1 10 0v4",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  database: "M12 8c4.97 0 9-1.34 9-3s-4.03-3-9-3-9 1.34-9 3 4.03 3 9 3zM3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3",
  layers: "M12 2 2 7l10 5 10-5zM2 17l10 5 10-5M2 12l10 5 10-5",
  film: "M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM7 4v16M17 4v16M3 12h18M3 8h4M3 16h4M17 8h4M17 16h4",
  code: "m16 18 6-6-6-6M8 6l-6 6 6 6",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  cpu: "M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 9h6v6H9z",
  dashboard: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
  calendar: "M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM16 2v4M8 2v4M3 10h18",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  chevleft: "m15 18-6-6 6-6",
  chevright: "m9 18 6-6-6-6",
  panel: "M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 3v18",
  menu: "M3 6h18M3 12h18M3 18h18",
  play: "M6 4l14 8-14 8z",
  pause: "M6 4h4v16H6zM14 4h4v16h-4z",
  pin: "M12 17v5M9 3h6l-1 7 3 3v2H7v-2l3-3z",
  checkcircle: "M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4 12 14.01l-3-3",
  circle: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  timer: "M10 2h4M12 14l3-3M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z",
  target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  external: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3",
  paperclip: "m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48",
};

export function Icon({ name, className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

// ---------- Buttons (class strings so they work on <button> and <a>) ----------
const btn =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50";
export const btnPrimary = `${btn} bg-pup-maroon text-white hover:bg-[#6a0000] active:bg-[#560000]`;
export const btnGold = `${btn} bg-pup-gold text-[#4a0508] hover:bg-[#ffc61a] active:bg-[#e0a800]`;
export const btnSecondary = `${btn} border border-line bg-surface text-ink hover:bg-surface-2 active:bg-line/60`;
export const btnGhost = `${btn} text-accent hover:bg-pup-maroon/10 dark:hover:bg-pup-gold/10`;

// ---------- People ----------
export function Avatar({ name, size = "md" }) {
  const dim = size === "sm" ? "h-8 w-8 text-xs" : size === "lg" ? "h-12 w-12 text-base" : "h-10 w-10 text-sm";
  return (
    <span
      className={`${dim} inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white`}
      style={courseTheme(name)}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

// ---------- Feedback ----------
export function Spinner({ label = "Loading" }) {
  return (
    <div className="flex justify-center py-20" role="status" aria-label={label}>
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-line border-t-pup-maroon motion-reduce:animate-none dark:border-t-pup-gold" />
    </div>
  );
}

export function EmptyState({ icon = "book", title, children, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-14 text-center">
      <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-pup-maroon/10 text-accent">
        <Icon name={icon} className="h-7 w-7" />
      </span>
      <h3 className="font-display text-lg font-bold tracking-wide text-ink">{title}</h3>
      {children && <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Alert({ kind = "error", children }) {
  const style =
    kind === "error"
      ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
      : "border-line bg-surface-2 text-ink";
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`mb-4 flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm ${style}`}>
      <Icon name={kind === "error" ? "alert" : "info"} className="mt-0.5 h-4 w-4 shrink-0" />
      {children}
    </div>
  );
}

// ---------- Forms ----------
const inputBase =
  "w-full rounded-lg border-[1.5px] bg-surface px-4 py-2.5 text-base text-ink placeholder:text-muted/70 outline-none transition";
const inputOk =
  "border-muted/50 focus:border-pup-maroon focus:shadow-[0_0_0_3px_rgba(128,0,0,0.15)] dark:focus:border-pup-gold dark:focus:shadow-[0_0_0_3px_rgba(242,183,5,0.25)]";
const inputBad = "border-red-600 focus:shadow-[inset_0_0_0_1px_rgb(220,38,38)]";

export function Field({ label, error, hint, as: Tag = "input", id, className = "", children, ...props }) {
  return (
    <div className="mb-4">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <Tag
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-err` : undefined}
        className={`${inputBase} ${error ? inputBad : inputOk} ${className}`}
        {...props}
      >
        {children}
      </Tag>
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-err`} className="mt-1.5 flex items-start gap-1.5 text-sm text-red-600 dark:text-red-400">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

// Click or drag a file in. Checks type and size before anything is uploaded.
export function FileDrop({ file, onFile, accept, maxMb, hint, onError, error, typesLabel }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);

  function choose(f) {
    if (!f) return;
    const ext = "." + f.name.split(".").pop().toLowerCase();
    if (!accept.includes(ext)) return onError(`That file type is not allowed. Use ${typesLabel ?? accept.join(", ")}.`);
    if (f.size > maxMb * 1024 * 1024) return onError(`File is too large. The limit is ${maxMb} MB.`);
    onFile(f);
  }

  if (file) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-line bg-surface-2 px-4 py-3">
        <Icon name="file" className="h-5 w-5 shrink-0 text-accent" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">{file.name}</p>
          <p className="text-xs text-muted">{formatBytes(file.size)}</p>
        </div>
        <button type="button" onClick={() => onFile(null)} className="rounded p-1.5 text-muted hover:bg-line/60 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold" aria-label="Remove file">
          <Icon name="x" className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); choose(e.dataTransfer.files[0]); }}
        className={`flex w-full flex-col items-center gap-1 rounded-lg border-2 border-dashed px-4 py-6 text-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold ${
          error ? "border-red-600" : over ? "border-pup-maroon bg-pup-maroon/5 dark:border-pup-gold" : "border-muted/40 hover:border-pup-maroon hover:bg-surface-2 dark:hover:border-pup-gold"
        }`}
      >
        <Icon name="upload" className="h-6 w-6 text-accent" />
        <span className="text-sm font-semibold text-ink">Choose a file or drag it here</span>
        <span className="text-xs text-muted">{hint}</span>
      </button>
      <input ref={input} type="file" accept={accept.join(",")} className="sr-only" tabIndex={-1} onChange={(e) => { choose(e.target.files[0]); e.target.value = ""; }} />
    </div>
  );
}

// ---------- Modal ----------
export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="card-in max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-surface p-6 shadow-2xl sm:max-w-lg sm:rounded-2xl sm:p-8"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2 id="modal-title" className="font-display text-xl font-bold tracking-wide text-ink">
            {title}
          </h2>
          <button onClick={onClose} className="-mr-2 -mt-1 rounded-lg p-2 text-muted hover:bg-line/60 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold" aria-label="Close">
            <Icon name="x" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function CopyButton({ text, label = "Copy" }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {
      /* clipboard blocked: the code is still visible to copy by hand */
    }
  }
  return (
    <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-accent hover:bg-pup-maroon/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold dark:hover:bg-pup-gold/10">
      <Icon name={done ? "check" : "copy"} className="h-4 w-4" />
      {done ? "Copied" : label}
    </button>
  );
}

// ---------- Small "..." menu used on posts, comments and assignments ----------
export function ActionMenu({ label, items }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold"
      >
        <Icon name="more" />
      </button>
      {open && (
        <>
          <button type="button" className="fixed inset-0 z-10 cursor-default" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} />
          <div role="menu" className="absolute right-0 z-20 mt-1 w-48 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-xl">
            {items.map((it) => (
              <button
                key={it.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  it.onClick();
                }}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium transition hover:bg-surface-2 focus:bg-surface-2 focus:outline-none ${it.danger ? "text-red-700 dark:text-red-400" : "text-ink"}`}
              >
                <Icon name={it.icon} className="h-4 w-4" />
                {it.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ---------- Status chip (graded / turned in / late / missing / assigned / hidden) ----------
const CHIP = {
  graded: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200",
  done: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200",
  late: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
  missing: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
  assigned: "bg-line text-muted",
  hidden: "bg-line text-muted",
  review: "bg-pup-maroon/10 text-accent",
};
export function StatusChip({ kind, children }) {
  return <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${CHIP[kind]}`}>{children}</span>;
}

// ---------- Cards: 1px border, no heavy shadow, soft lift on hover ----------
export const card = "rounded-2xl border border-line bg-surface";
export const cardHover = "transition hover:border-pup-maroon/40 hover:shadow-md dark:hover:border-pup-gold/40 motion-reduce:transition-none";

// ---------- Progress ----------
export function ProgressRing({ value, size = 56, stroke = 6, children, label }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = value == null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label ?? (value == null ? "No progress yet" : `${v}% complete`)}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-line" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * v) / 100}
          className="stroke-accent transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-center text-xs font-bold tabular-nums text-ink">
        {children ?? (value == null ? "–" : `${v}%`)}
      </span>
    </div>
  );
}

export function ProgressBar({ value, className = "" }) {
  const v = value == null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-line ${className}`} role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-pup-maroon transition-[width] duration-700 dark:bg-pup-gold motion-reduce:transition-none" style={{ width: `${v}%` }} />
    </div>
  );
}

// ---------- Subject badge: small tinted square with an icon chosen from the subject ----------
export function SubjectBadge({ course, size = "md" }) {
  const colorFor = useCourseColor();
  const dim = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-14 w-14" : "h-11 w-11";
  const icon = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-7 w-7" : "h-5 w-5";
  return (
    <span className={`subj-badge ${dim} inline-flex shrink-0 items-center justify-center rounded-xl`} style={{ "--subj": colorFor(course) }} aria-hidden="true">
      <Icon name={subjectIcon(course)} className={icon} />
    </span>
  );
}
