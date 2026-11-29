import CampusBackdrop from "../components/CampusBackdrop";
import Brand from "../components/Brand";

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

function CapIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true" {...stroke}>
      <path d="M21.42 10.92a1 1 0 0 0-.02-1.84L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.83l8.57 3.91a2 2 0 0 0 1.66 0z" />
      <path d="M22 10v6" />
      <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
    </svg>
  );
}

function BoardIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true" {...stroke}>
      <path d="M2 3h20" />
      <path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3" />
      <path d="m7 21 5-5 5 5" />
    </svg>
  );
}

function Chevron({ className = "" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-5 w-5 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none ${className}`}
      aria-hidden="true"
      {...stroke}
      strokeWidth={2.4}
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

const PORTALS = [
  { role: "STUDENT", title: "Student", Icon: CapIcon, primary: true },
  { role: "FACULTY", title: "Faculty", Icon: BoardIcon, primary: false },
];

export default function Welcome({ onChoose }) {
  return (
    <CampusBackdrop>
      <main className="card-in mx-auto w-full max-w-[33rem] rounded-2xl bg-white/95 p-8 shadow-[0_20px_40px_rgba(0,0,0,0.25)] sm:p-10 border border-white/60 backdrop-blur">
        <Brand className="justify-center" />

        <h1 className="mt-7 text-center font-brand text-4xl font-bold tracking-[0.08em] text-gray-900 sm:text-[2.6rem]">SCHOLARIS</h1>
        <div className="mx-auto mt-4 flex h-1 w-16 overflow-hidden rounded-full" aria-hidden="true">
          <span className="w-1/2 bg-pup-gold" />
          <span className="w-1/2 bg-pup-maroon" />
        </div>

        <p className="mx-auto mt-4 max-w-sm text-center text-[15px] leading-relaxed text-gray-700">
          The official learning platform for students and faculty across all colleges and departments.
        </p>

        <p className="mb-3 mt-8 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 sm:text-xs">Sign in as</p>
        <div className="space-y-3">
          {PORTALS.map(({ role, title, Icon, primary }) => (
            <button
              key={role}
              onClick={() => onChoose(role)}
              className={`group flex min-h-12 w-full items-center gap-3.5 rounded-xl border-2 border-pup-maroon px-4 py-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold focus-visible:ring-offset-2 ${
                primary
                  ? "bg-pup-maroon text-white hover:bg-[#6a0000] active:bg-[#560000]"
                  : "bg-white text-pup-maroon hover:bg-pup-maroon/[0.06] active:bg-pup-maroon/10"
              }`}
            >
              <Icon />
              <span className="flex-1 text-base font-bold uppercase tracking-wide">{title}</span>
              <Chevron className={primary ? "text-pup-gold" : "text-pup-maroon"} />
            </button>
          ))}
        </div>

      </main>
    </CampusBackdrop>
  );
}
