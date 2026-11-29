import { useState } from "react";
import { useAuth } from "./context/AuthContext";
import { CoursesProvider } from "./context/CoursesContext";
import { useHashRoute } from "./lib/useHashRoute";
import Shell from "./components/Shell";
import { PreviewProvider } from "./components/FilePreview";
import Welcome from "./pages/Welcome";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Courses from "./pages/Courses";
import Classroom from "./pages/Classroom";
import Assignment from "./pages/Assignment";
import Todo from "./pages/Todo";
import GradebookOverview from "./pages/GradebookOverview";

export default function App() {
  const { user, loading } = useAuth();
  const route = useHashRoute();
  const [portal, setPortal] = useState(null); // null | "STUDENT" | "FACULTY"

  if (loading) return null;

  if (user) {
    return (
      <CoursesProvider>
        <PreviewProvider>
          <Shell route={route}>
            {route.name === "home" && <Home />}
            {route.name === "courses" && <Courses />}
            {route.name === "course" && <Classroom key={route.courseId} route={route} />}
            {route.name === "work" && <Assignment key={route.assignmentId} route={route} />}
            {route.name === "todo" && <Todo view={route.view} />}
            {route.name === "gradebook" && <GradebookOverview />}
          </Shell>
        </PreviewProvider>
      </CoursesProvider>
    );
  }

  if (portal) return <Login role={portal} onBack={() => setPortal(null)} />;
  return <Welcome onChoose={setPortal} />;
}
