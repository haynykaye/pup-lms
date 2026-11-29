import { useEffect, useState } from "react";

// Tiny hash router (no extra packages).
//   #/                      Dashboard          #/courses            All courses
//   #/todo                  To-do (list)       #/calendar           To-do (week)
//   #/grades                Gradebook          #/c/:id/:tab         A course
//   #/c/:id/work/:aid       An assignment
export const COURSE_TABS = ["overview", "modules", "assessments", "performance", "roster"];
// Old links keep working
const ALIASES = { stream: "overview", classwork: "modules", people: "roster", grades: "performance" };

function parse(hash) {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "todo") return { name: "todo", view: "list" };
  if (parts[0] === "calendar") return { name: "todo", view: "week" };
  if (parts[0] === "courses") return { name: "courses" };
  if (parts[0] === "grades") return { name: "gradebook" };
  if (parts[0] === "c" && parts[1]) {
    if (parts[2] === "work" && parts[3]) return { name: "work", courseId: parts[1], assignmentId: parts[3] };
    const raw = ALIASES[parts[2]] ?? parts[2];
    return { name: "course", courseId: parts[1], tab: COURSE_TABS.includes(raw) ? raw : "overview" };
  }
  return { name: "home" };
}

export function useHashRoute() {
  const [route, setRoute] = useState(() => parse(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parse(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export const go = (path) => {
  window.location.hash = path;
};
