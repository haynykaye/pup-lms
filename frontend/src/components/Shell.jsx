import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCourses } from "../context/CoursesContext";
import pupSeal from "../assets/pupSeal";
import { Avatar, Icon, SubjectBadge } from "./ui";

const PREF = "scholaris:sidebar";
const readCollapsed = () => {
  try {
    return localStorage.getItem(PREF) === "collapsed";
  } catch {
    return false;
  }
};

// Left sidebar (collapsible on desktop, a slide-in drawer on phones) around every signed-in page
export default function Shell({ route, children }) {
  const { user, logout } = useAuth();
  const { courses } = useCourses();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(document.documentElement.classList.contains("dark"));
  const isFaculty = user.role === "FACULTY";

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(PREF, next ? "collapsed" : "expanded");
    } catch {
      /* storage unavailable: the choice just will not be remembered */
    }
  }
  function toggleTheme() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* storage unavailable: theme just will not be remembered */
    }
    setDark(next);
  }

  const nav = [
    { href: "#/", label: "Dashboard", icon: "dashboard", active: route.name === "home" },
    { href: "#/courses", label: "Courses", icon: "book", active: route.name === "courses" },
    { href: "#/todo", label: isFaculty ? "To review" : "To-do", icon: "todo", active: route.name === "todo" && route.view === "list" },
    { href: "#/calendar", label: "Calendar", icon: "calendar", active: route.name === "todo" && route.view === "week" },
    { href: "#/grades", label: "Gradebook", icon: "chart", active: route.name === "gradebook" },
  ];
  const inCourse = (id) => (route.name === "course" || route.name === "work") && route.courseId === id;

  // labels hide only when the desktop sidebar is collapsed (the phone drawer always shows them)
  const hide = collapsed ? "lg:hidden" : "";
  const itemBase =
    "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold";
  const itemState = (active) => (active ? "bg-pup-maroon/10 font-semibold text-accent" : "text-muted hover:bg-line/50 hover:text-ink");
  const center = collapsed ? "lg:justify-center lg:px-0" : "";

  return (
    <div className="min-h-screen bg-page text-ink">
      {/* phone top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-surface-2 px-4 lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink hover:bg-line/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
          <Icon name="menu" />
        </button>
        <img src={pupSeal} alt="" className="h-8 w-8" />
        <span className="font-brand text-base font-semibold tracking-[0.14em]">SCHOLARIS</span>
      </header>

      {open && <button className="fixed inset-0 z-40 bg-black/50 lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)} />}

      <aside
        aria-label="Sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-line bg-surface-2 transition-[width,transform] duration-200 motion-reduce:transition-none lg:z-30 lg:translate-x-0 ${collapsed ? "lg:w-[4.5rem]" : "lg:w-72"} ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className={`flex h-16 shrink-0 items-center gap-3 px-4 ${collapsed ? "lg:justify-center lg:px-0" : ""}`}>
          <a href="#/" onClick={() => setOpen(false)} className="flex min-w-0 items-center gap-3 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold" aria-label="SCHOLARIS home">
            <img src={pupSeal} alt="" className="h-9 w-9 shrink-0" />
            <span className={`font-brand text-base font-semibold tracking-[0.14em] ${hide}`}>SCHOLARIS</span>
          </a>
          {!collapsed && (
            <button onClick={toggleCollapsed} aria-label="Collapse sidebar" aria-pressed="false" className="ml-auto hidden h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-line/50 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold lg:inline-flex">
              <Icon name="chevleft" />
            </button>
          )}
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-line/50 lg:hidden">
            <Icon name="x" />
          </button>
        </div>
        {collapsed && (
          <button onClick={toggleCollapsed} aria-label="Expand sidebar" aria-pressed="true" className="mx-auto mb-2 hidden h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-line/50 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold lg:inline-flex">
            <Icon name="chevright" />
          </button>
        )}

        <nav aria-label="Main" className="shrink-0 space-y-1 px-3">
          {nav.map((n) => (
            <a key={n.href} href={n.href} title={n.label} aria-label={n.label} aria-current={n.active ? "page" : undefined} onClick={() => setOpen(false)} className={`${itemBase} ${itemState(n.active)} ${center}`}>
              {n.active && <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-pup-maroon dark:bg-pup-gold" />}
              <Icon name={n.icon} className="h-5 w-5 shrink-0" />
              <span className={hide}>{n.label}</span>
            </a>
          ))}
        </nav>

        <div className="mt-5 flex min-h-0 flex-1 flex-col px-3">
          <p className={`px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted ${hide}`}>My subjects</p>
          <nav aria-label="My subjects" className="min-h-0 flex-1 space-y-1 overflow-y-auto pb-3">
            {courses === null && <p className={`px-3 text-xs text-muted ${hide}`}>Loading...</p>}
            {courses?.length === 0 && <p className={`px-3 text-xs leading-relaxed text-muted ${hide}`}>{isFaculty ? "Create a class to see it here." : "Join a class to see it here."}</p>}
            {courses?.map((c) => {
              const active = inCourse(c.id);
              return (
                <a key={c.id} href={`#/c/${c.id}/overview`} title={`${c.code} · ${c.title}`} aria-label={`${c.code} ${c.title}`} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)} className={`${itemBase} ${itemState(active)} ${center} !py-2`}>
                  {active && <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-pup-maroon dark:bg-pup-gold" />}
                  <SubjectBadge course={c} size="sm" />
                  <span className={`min-w-0 leading-tight ${hide}`}>
                    <span className="block truncate">{c.code}</span>
                    <span className="block truncate text-xs font-normal text-muted">{c.title}</span>
                  </span>
                </a>
              );
            })}
          </nav>
        </div>

        <div className={`shrink-0 border-t border-line p-3 ${collapsed ? "lg:flex lg:flex-col lg:items-center lg:gap-2" : ""}`}>
          <div className={`mb-2 flex items-center gap-3 px-1 ${collapsed ? "lg:mb-0 lg:justify-center lg:px-0" : ""}`}>
            <Avatar name={user.name} size="sm" />
            <div className={`min-w-0 leading-tight ${hide}`}>
              <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
              <p className="text-[11px] uppercase tracking-wider text-muted">{isFaculty ? "Faculty" : "Student"}</p>
            </div>
          </div>
          <div className={`flex gap-2 ${collapsed ? "lg:flex-col" : ""}`}>
            <button onClick={toggleTheme} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"} className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-muted transition hover:bg-line/50 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
              <Icon name={dark ? "sun" : "moon"} />
            </button>
            <button onClick={logout} aria-label="Log out" title="Log out" className={`inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-line text-sm font-semibold text-ink transition hover:bg-line/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold ${collapsed ? "lg:w-10 lg:flex-none" : ""}`}>
              <Icon name="logout" className="h-4 w-4" />
              <span className={hide}>Log out</span>
            </button>
          </div>
        </div>
      </aside>

      <div className={`transition-[padding] duration-200 motion-reduce:transition-none ${collapsed ? "lg:pl-[4.5rem]" : "lg:pl-72"}`}>{children}</div>
    </div>
  );
}
