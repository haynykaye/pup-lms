import { createContext, useCallback, useContext, useState } from "react";

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const show = useCallback(
    (message, type = "error") => {
      const id = Date.now() + Math.random();
      // Keep at most the 3 newest so messages never pile up over the page
      setToasts((t) => [...t.slice(-2), { id, message, type }]);
      setTimeout(() => dismiss(id), 4000);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed right-4 top-16 z-[60] lg:bottom-6 lg:right-6 lg:top-auto flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2">
        {toasts.map((t) => (
          <button
            key={t.id}
            onClick={() => dismiss(t.id)}
            role={t.type === "error" ? "alert" : "status"}
            className={`pointer-events-auto rounded-lg px-4 py-3 text-left text-sm font-medium leading-snug text-white shadow-lg ${
              t.type === "success" ? "bg-green-700" : t.type === "info" ? "bg-slate-700" : "bg-red-700"
            }`}
          >
            {t.message}
          </button>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
