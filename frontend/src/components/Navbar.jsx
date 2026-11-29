import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import pupSeal from "../assets/pupSeal";
import { useHashRoute } from "../lib/useHashRoute";
import { Avatar, Icon } from "./ui";

export default function Navbar() {
  const { user, logout } = useAuth();
  const route = useHashRoute();
  const [dark, setDark] = useState(document.documentElement.classList.contains("dark"));

  function toggleTheme() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* storage unavailable: theme just won't be remembered */
    }
    setDark(next);
  }

  const iconBtn =
    "inline-flex h-10 w-10 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold";

  return (
    <header className="sticky top-0 z-40 border-b-2 border-pup-gold/80 bg-pup-maroon text-white shadow-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        <a href="#/" className="flex items-center gap-3 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
          <img src={pupSeal} alt="" className="h-10 w-10" />
          <span className="hidden font-brand text-lg font-semibold tracking-[0.14em] md:inline">SCHOLARIS</span>
        </a>

        {user && (
          <nav aria-label="Main" className="mr-auto flex items-center gap-1">
            {[
              ["#/", "Classes", route.name !== "todo"],
              ["#/todo", user.role === "FACULTY" ? "To review" : "To-do", route.name === "todo"],
            ].map(([href, label, active]) => (
              <a
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold ${active ? "bg-white/15 text-white" : "text-white/75 hover:bg-white/10 hover:text-white"}`}
              >
                {label}
              </a>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-1.5 sm:gap-3">
          {user && (
            <div className="mr-1 hidden items-center gap-3 sm:flex">
              <Avatar name={user.name} size="sm" />
              <div className="leading-tight">
                <p className="text-sm font-semibold">{user.name}</p>
                <p className="text-[11px] uppercase tracking-wider text-white/70">{user.role === "FACULTY" ? "Faculty" : "Student"}</p>
              </div>
            </div>
          )}
          <button onClick={toggleTheme} className={iconBtn} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>
            <Icon name={dark ? "sun" : "moon"} />
          </button>
          {user && (
            <button onClick={logout} className="inline-flex items-center gap-2 rounded-lg bg-pup-gold px-4 py-2 text-sm font-semibold text-[#4a0508] transition hover:bg-[#ffc61a] focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
              <Icon name="logout" className="h-4 w-4" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
