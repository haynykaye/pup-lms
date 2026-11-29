import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";

// Loads one class (announcements, classwork, materials, people) and lets pages update it in place
export function useClassroom(courseId) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    return api(`/courses/${courseId}`)
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((err) => setError(err.message));
  }, [courseId]);

  // The page remounts (key) for each class, so state starts fresh
  useEffect(() => {
    load();
  }, [load]);

  return { data, setData, error, reload: load };
}
