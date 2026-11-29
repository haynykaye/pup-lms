import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { fileHref } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { previewKind, extOf } from "../lib/fileTypes";
import { Icon, btnSecondary } from "./ui";

const PreviewContext = createContext(null);
export const usePreview = () => useContext(PreviewContext);

const LIMIT = 300 * 1024; // show at most 300 KB of a text file

function TextViewer({ url }) {
  const [state, setState] = useState({ loading: true, text: "", cut: false, error: "" });
  useEffect(() => {
    let live = true;
    fetch(url)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error("The file could not be loaded."))))
      .then((t) => live && setState({ loading: false, text: t.slice(0, LIMIT), cut: t.length > LIMIT, error: "" }))
      .catch((e) => live && setState({ loading: false, text: "", cut: false, error: e.message }));
    return () => {
      live = false;
    };
  }, [url]);

  if (state.loading) return <p className="p-6 text-sm text-muted">Loading...</p>;
  if (state.error) return <p className="p-6 text-sm text-red-700 dark:text-red-400">{state.error}</p>;
  const lines = state.text.split("\n");
  return (
    <div className="h-full overflow-auto bg-surface-2 py-3 font-mono text-[13px] leading-6">
      {lines.map((line, i) => (
        <div key={i} className="flex">
          <span className="w-12 shrink-0 select-none pr-3 text-right text-muted/70">{i + 1}</span>
          <span className="whitespace-pre-wrap break-all pr-4 text-ink">{line || " "}</span>
        </div>
      ))}
      {state.cut && <p className="px-4 pt-3 text-xs text-muted">Showing the first 300 KB. Download the file to see the rest.</p>}
    </div>
  );
}

// Personal notes live on this device only (localStorage), one set per person per file
function Notes({ storageKey }) {
  const [text, setText] = useState(() => {
    try {
      return localStorage.getItem(storageKey) ?? "";
    } catch {
      return "";
    }
  });
  const [saved, setSaved] = useState(true);
  const timer = useRef(null);

  function change(e) {
    const v = e.target.value;
    setText(v);
    setSaved(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, v);
      } catch {
        /* storage unavailable: notes just will not be remembered */
      }
      setSaved(true);
    }, 400);
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor="preview-notes" className="text-sm font-semibold text-ink">My notes</label>
        <span className="text-xs text-muted" aria-live="polite">{saved ? "Saved on this device" : "Saving..."}</span>
      </div>
      <textarea
        id="preview-notes"
        value={text}
        onChange={change}
        placeholder="Jot down questions or key points while you read"
        className="min-h-40 flex-1 resize-none rounded-lg border-[1.5px] border-muted/40 bg-surface px-4 py-3 text-sm leading-relaxed text-ink placeholder:text-muted/70 outline-none transition focus:border-pup-maroon focus:shadow-[0_0_0_3px_rgba(128,0,0,0.15)] dark:focus:border-pup-gold dark:focus:shadow-[0_0_0_3px_rgba(242,183,5,0.25)]"
      />
    </div>
  );
}

function Reader({ file, onClose, userId }) {
  const kind = previewKind(file.name);
  const href = fileHref(file.url);
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-modal="true" aria-label={`Preview of ${file.name}`} className="flex h-full w-full max-w-5xl flex-col bg-page shadow-2xl motion-safe:animate-[slide-in_0.25s_ease-out]">
        <header className="flex items-center gap-3 border-b border-line bg-surface px-5 py-3">
          <Icon name="file" className="h-5 w-5 shrink-0 text-accent" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-semibold text-ink">{file.name}</h2>
            <p className="text-xs text-muted">{extOf(file.name).slice(1).toUpperCase() || "FILE"} preview</p>
          </div>
          <a href={href} download={file.name} className={`${btnSecondary} !px-3 !py-2`}>
            <Icon name="download" className="h-4 w-4" />
            <span className="hidden sm:inline">Download</span>
          </a>
          <button ref={closeRef} onClick={onClose} aria-label="Close preview" className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
            <Icon name="x" />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-1">
          <div className="min-h-0 overflow-hidden border-b border-line bg-surface lg:border-b-0 lg:border-r">
            {kind === "pdf" && <iframe src={href} title={file.name} className="h-full w-full" />}
            {kind === "image" && (
              <div className="flex h-full items-center justify-center overflow-auto bg-surface-2 p-4">
                <img src={href} alt={file.name} className="max-h-full max-w-full object-contain" />
              </div>
            )}
            {kind === "text" && <TextViewer url={href} />}
            {kind === "none" && (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
                <Icon name="file" className="h-10 w-10 text-muted" />
                <p className="max-w-xs text-sm text-muted">This file type cannot be previewed in the browser. Download it to open it, and keep taking notes here.</p>
              </div>
            )}
          </div>
          <div className="max-h-[40vh] overflow-y-auto p-4 lg:max-h-none">
            <Notes storageKey={`scholaris:notes:${userId}:${file.url}`} />
          </div>
        </div>
      </aside>
    </div>
  );
}

export function PreviewProvider({ children }) {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const close = useCallback(() => setFile(null), []);

  // Sample seed files point to other websites, so those just open in a new tab
  const open = useCallback((f) => {
    if (/^https?:/i.test(f.url)) window.open(f.url, "_blank", "noopener");
    else setFile(f);
  }, []);

  return (
    <PreviewContext.Provider value={open}>
      {children}
      {file && <Reader key={file.url} file={file} onClose={close} userId={user?.id ?? "guest"} />}
    </PreviewContext.Provider>
  );
}
