import { useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import CampusBackdrop from "../components/CampusBackdrop";
import Brand from "../components/Brand";

// ID formats are based on the seeded accounts (2023-00003-SP-0 / 2026-00002-FAC).
const COPY = {
  STUDENT: {
    heading: "Student sign in",
    idLabel: "Student Number",
    idPlaceholder: "e.g. 2023-00003-SP-0",
    pattern: /^\d{4}-\d{5}-[A-Z]{2}-\d$/,
    idRequired: "Student Number is required.",
    idFormat: "Enter a valid Student Number, e.g. 2023-00003-SP-0.",
    authFail: "Incorrect Student Number or Password.",
    help: "Can’t log in? Please contact your Department Office.",
    reset: "To reset your password, please visit or email your Department Office with your Student ID.",
  },
  FACULTY: {
    heading: "Faculty sign in",
    idLabel: "Faculty Number",
    idPlaceholder: "e.g. 2026-00002-FAC",
    pattern: /^\d{4}-\d{5}-[A-Z]{3}$/,
    idRequired: "Faculty Number is required.",
    idFormat: "Enter a valid Faculty Number, e.g. 2026-00002-FAC.",
    authFail: "Incorrect Faculty Number or Password.",
    help: "Can’t log in? Please contact your Department Office.",
    reset: "To reset your password, please visit or email your Department Office with your Faculty ID.",
  },
};

const BASE =
  "w-full rounded-lg border-[1.5px] bg-white px-4 py-3 text-base text-gray-900 placeholder:text-gray-500 outline-none transition";
const STATE = {
  neutral: "border-gray-400 focus:border-pup-maroon focus:shadow-[0_0_0_3px_rgba(128,0,0,0.15)]",
  valid: "border-green-600 shadow-[0_0_0_3px_rgba(22,163,74,0.18)]",
  error: "border-red-600 focus:shadow-[inset_0_0_0_1px_rgb(220,38,38)]",
};

const icon = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" {...icon}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" {...icon}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.5h.01" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-pup-maroon" aria-hidden="true" {...icon}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 7.5h.01" />
    </svg>
  );
}

export default function Login({ role, onBack }) {
  const { login } = useAuth();
  const toast = useToast();
  const copy = COPY[role];
  const idRef = useRef(null);
  const pwRef = useRef(null);

  const [schoolId, setSchoolId] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [idFocused, setIdFocused] = useState(false);
  const [idTouched, setIdTouched] = useState(false);
  const [errors, setErrors] = useState({}); // field errors found on submit
  const [auth, setAuth] = useState(null); // { fields: boolean, message } from the server
  const [notice, setNotice] = useState(null);

  const normalized = schoolId.trim().toUpperCase();
  const idValid = copy.pattern.test(normalized);
  // Wrong format is only flagged once the user has left the field
  const idBadFormat = idTouched && !idFocused && normalized !== "" && !idValid;

  let idState = "neutral";
  if (errors.id || auth?.fields || idBadFormat) idState = "error";
  else if (idFocused && idValid) idState = "valid"; // green only while the user is on this field

  const hasBanner = Boolean(auth || notice);
  const pwState = errors.pw || auth?.fields ? "error" : "neutral";
  const idMessage = errors.id || (idBadFormat ? copy.idFormat : null);

  function clearFeedback(field) {
    setErrors((e) => ({ ...e, [field]: null }));
    setAuth(null);
    setNotice(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    // Client-side validation before calling the API
    const next = {};
    if (!normalized) next.id = copy.idRequired;
    else if (!idValid) next.id = copy.idFormat;
    if (!password) next.pw = "Password is required.";

    setErrors(next);
    setAuth(null);
    setNotice(null);
    if (next.id || next.pw) {
      (next.id ? idRef : pwRef).current?.focus();
      return;
    }

    setBusy(true);
    try {
      await login(normalized, password, role);
      toast("Welcome back!", "success");
    } catch (err) {
      if (err.status === 401) {
        // The server never says which of the two was wrong, so both fields are marked
        setAuth({ fields: true, message: copy.authFail });
        pwRef.current?.focus();
      } else {
        setAuth({ fields: false, message: err.message });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <CampusBackdrop>
      <form
        onSubmit={handleSubmit}
        noValidate
        className={`card-in mx-auto w-full max-w-[33rem] rounded-2xl border border-white/60 bg-white/95 p-8 shadow-[0_20px_40px_rgba(0,0,0,0.25)] backdrop-blur ${
          hasBanner ? "sm:px-10 sm:py-7" : "sm:p-10"
        }`}
      >
        <button
          type="button"
          onClick={onBack}
          className={`${hasBanner ? "mb-3" : "mb-6"} inline-block py-1 text-sm font-medium text-pup-maroon hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-maroon`}
        >
          &larr; Back
        </button>

        <Brand className={hasBanner ? "mb-4" : "mb-6"} />
        <h2 className={`${hasBanner ? "mb-4" : "mb-6"} font-display text-2xl font-extrabold tracking-tight text-gray-900`}>{copy.heading}</h2>

        {/* Form-level messages sit under the heading so the button and footer never move */}
        {auth && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertIcon />
            {auth.message}
          </div>
        )}
        {notice && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700"
          >
            <InfoIcon />
            {notice}
          </div>
        )}

        {/* ID number */}
        <div className="mb-5">
          <label htmlFor="schoolId" className="mb-1.5 block text-sm font-medium text-gray-700">
            {copy.idLabel}
          </label>
          <div className="relative">
            <input
              id="schoolId"
              ref={idRef}
              value={schoolId}
              onChange={(e) => {
                setSchoolId(e.target.value);
                clearFeedback("id");
              }}
              onFocus={() => setIdFocused(true)}
              onBlur={() => {
                setIdFocused(false);
                setIdTouched(true);
              }}
              className={`${BASE} pr-11 ${STATE[idState]}`}
              placeholder={copy.idPlaceholder}
              autoComplete="username"
              aria-invalid={idState === "error"}
              aria-describedby={idMessage ? "schoolId-msg" : undefined}
              autoFocus
            />
            {idState === "valid" && (
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-green-600">
                <CheckIcon />
              </span>
            )}
          </div>
          {idMessage && (
            <p id="schoolId-msg" className="mt-1.5 flex items-start gap-1.5 text-sm text-red-700">
              <AlertIcon />
              {idMessage}
            </p>
          )}
        </div>

        {/* Password */}
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-gray-700">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            ref={pwRef}
            type={show ? "text" : "password"}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearFeedback("pw");
            }}
            className={`${BASE} pr-20 ${STATE[pwState]}`}
            placeholder="Enter your password"
            autoComplete="current-password"
            aria-invalid={pwState === "error"}
            aria-describedby={errors.pw ? "password-msg" : undefined}
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-3 py-2 text-sm font-medium text-pup-maroon hover:bg-pup-maroon/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-maroon"
          >
            {show ? "Hide" : "Show"}
          </button>
        </div>
        <div className="mt-2 flex items-start justify-between gap-3">
          {errors.pw ? (
            <p id="password-msg" className="flex items-start gap-1.5 text-sm text-red-700">
              <AlertIcon />
              {errors.pw}
            </p>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => {
              setAuth(null);
              setErrors({});
              setNotice(copy.reset);
            }}
            className="shrink-0 rounded py-0.5 text-sm font-medium text-pup-maroon hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-maroon"
          >
            Forgot password?
          </button>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-lg bg-pup-maroon py-3 text-base font-semibold text-white shadow-sm transition hover:bg-[#6a0000] active:scale-[0.99] active:bg-[#560000] focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transform-none"
        >
          {busy ? "Signing in..." : "Log in"}
        </button>

        <p className={`${hasBanner ? "mt-6 pt-4" : "mt-8 pt-5"} border-t border-gray-200 text-center text-xs leading-relaxed text-slate-600`}>
          {copy.help}
        </p>
      </form>
    </CampusBackdrop>
  );
}
