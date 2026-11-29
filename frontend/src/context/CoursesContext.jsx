import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "./AuthContext";
import { useToast } from "../components/Toast";
import { THEMES, courseColors } from "../lib/format";

// One shared list of the person's classes: the sidebar, dashboard and course pages all read it
const CoursesContext = createContext(null);
export const useCourses = () => useContext(CoursesContext);

export function CoursesProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [courses, setCourses] = useState(null);

  const reload = useCallback(() => {
    return api("/courses")
      .then((d) => setCourses(d.courses))
      .catch((err) => {
        toast(err.message);
        setCourses((c) => c ?? []);
      });
  }, [toast]);

  useEffect(() => {
    if (user) reload();
  }, [user, reload]);

  // Each class gets its own colour by position (sorted by course code), so classes never share one
  const colorMap = useMemo(() => {
    const sorted = [...(courses ?? [])].sort((a, b) => a.code.localeCompare(b.code));
    return Object.fromEntries(sorted.map((c, i) => [c.id, THEMES[i % THEMES.length][0]]));
  }, [courses]);

  return <CoursesContext.Provider value={{ courses, reload, colorMap }}>{children}</CoursesContext.Provider>;
}

// colorFor(course) -> the class's colour (falls back to a code-based colour outside the provider)
export function useCourseColor() {
  const ctx = useContext(CoursesContext);
  return (course) => ctx?.colorMap?.[course.id] ?? courseColors(course.code)[0];
}
