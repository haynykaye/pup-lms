import pupSeal from "../assets/pupSeal";

// Cinzel's numeral 1 looks like a capital I, so "1ST" would read "IST".
// This draws a proper 1 in the same weight so the tagline stays one uniform style.
function One() {
  return (
    <>
      <span className="sr-only">1</span>
      <svg viewBox="0 0 49 70" aria-hidden="true" className="mr-[0.06em] inline-block h-[0.7em] w-[0.49em]">
        <path
          fill="currentColor"
          d="M8 70V64H19V13L9 17.5V11.5L23 0.5H30V64H41V70Z"
        />
      </svg>
    </>
  );
}

// PUP seal on the left; the university name (larger) with the tagline (smaller) below it.
export default function Brand({ className = "" }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <img src={pupSeal} alt="PUP seal" className="h-12 w-12 shrink-0 sm:h-14 sm:w-14" />
      <div className="font-brand font-semibold uppercase">
        <p className="text-[12px] leading-snug tracking-[0.02em] sm:leading-none text-pup-maroon sm:whitespace-nowrap sm:text-[14px]">
          Polytechnic University of the Philippines
        </p>
        <p className="mt-2 text-[10px] leading-none tracking-[0.06em] text-slate-600 sm:text-[11px]">
          The Country’s <One />
          ST PolytechnicU
        </p>
      </div>
    </div>
  );
}
