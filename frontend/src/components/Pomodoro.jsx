import { useEffect, useRef, useState } from "react";
import { useToast } from "./Toast";
import { Icon } from "./ui";

// A quiet focus timer. State is kept in localStorage so it survives moving between pages;
// it only counts time while this browser tab is open.
const MODES = {
  focus: { label: "Focus", minutes: 25 },
  short: { label: "Short break", minutes: 5 },
  long: { label: "Long break", minutes: 15 },
};
const KEY = "scholaris:pomodoro";
const today = () => new Date().toISOString().slice(0, 10);

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && MODES[s.mode]) return s;
  } catch {
    /* ignore a corrupt or missing value */
  }
  return { mode: "focus", endsAt: null, remaining: MODES.focus.minutes * 60000, day: today(), sessions: 0 };
}
function save(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable: the timer still works, it just will not be remembered */
  }
}

export default function Pomodoro() {
  const toast = useToast();
  const [st, setSt] = useState(() => {
    const s = load();
    return s.day === today() ? s : { ...s, day: today(), sessions: 0 };
  });
  const [now, setNow] = useState(() => Date.now());
  const finished = useRef(false);

  const running = st.endsAt !== null;
  const left = running ? Math.max(0, st.endsAt - now) : st.remaining;

  // tick once a second while running
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [running]);

  // finished?
  useEffect(() => {
    if (running && left === 0 && !finished.current) {
      finished.current = true;
      const next = { ...st, endsAt: null, remaining: MODES[st.mode].minutes * 60000, sessions: st.sessions + (st.mode === "focus" ? 1 : 0) };
      save(next);
      toast(st.mode === "focus" ? "Focus session complete. Time for a break." : "Break over. Ready to focus?", "info");
    }
  }, [running, left, st, toast]);

  function update(next) {
    finished.current = false;
    save(next);
    setSt(next);
    setNow(Date.now());
  }
  const start = () => update({ ...st, endsAt: Date.now() + left, remaining: left });
  const pause = () => update({ ...st, endsAt: null, remaining: left });
  const reset = () => update({ ...st, endsAt: null, remaining: MODES[st.mode].minutes * 60000 });
  const pick = (mode) => update({ ...st, mode, endsAt: null, remaining: MODES[mode].minutes * 60000 });

  // after "finished" we render from saved state
  const shown = running && left === 0 ? MODES[st.mode].minutes * 60000 : left;
  const mm = String(Math.floor(shown / 60000)).padStart(2, "0");
  const ss = String(Math.floor((shown % 60000) / 1000)).padStart(2, "0");
  const total = MODES[st.mode].minutes * 60000;

  return (
    <section className="flex h-full flex-col rounded-2xl border border-line bg-surface p-6" aria-label="Study timer">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Icon name="timer" className="h-4 w-4 text-accent" />
          Study timer
        </h2>
        <span className="text-xs text-muted" aria-label={`${st.sessions} focus sessions today`}>
          {st.sessions} today
        </span>
      </div>

      <div role="tablist" aria-label="Timer mode" className="mt-4 inline-flex gap-1 self-start rounded-lg bg-surface-2 p-1">
        {Object.entries(MODES).map(([key, m]) => (
          <button
            key={key}
            role="tab"
            aria-selected={st.mode === key}
            onClick={() => pick(key)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold ${st.mode === key ? "bg-surface text-accent shadow-sm" : "text-muted hover:text-ink"}`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <p className="mt-5 text-5xl font-bold tabular-nums tracking-tight text-ink" role="timer" aria-live="off">
        {mm}:{ss}
      </p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div className="h-full rounded-full bg-pup-maroon transition-[width] duration-500 dark:bg-pup-gold motion-reduce:transition-none" style={{ width: `${100 - (shown / total) * 100}%` }} />
      </div>

      <div className="mt-auto flex gap-2 pt-5">
        <button
          onClick={running ? pause : start}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-pup-maroon px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#6a0000] active:bg-[#560000] focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <Icon name={running ? "pause" : "play"} className="h-4 w-4" />
          {running ? "Pause" : st.remaining < total ? "Resume" : "Start"}
        </button>
        <button onClick={reset} aria-label="Reset timer" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-muted transition hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
          <Icon name="restore" className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
