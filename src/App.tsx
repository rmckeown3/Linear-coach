import { NavLink, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Home } from "./screens/Home.tsx";
import { LessonPage } from "./screens/Lesson.tsx";
import { Map } from "./screens/Map.tsx";
import { Play } from "./screens/Play.tsx";
import { Report } from "./screens/Report.tsx";
import { SkillPage } from "./screens/Skill.tsx";
import { Summary } from "./screens/Summary.tsx";
import { buildTest } from "./state/session.ts";
import { useStore } from "./state/store.tsx";

export function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Home />} />
        <Route path="map" element={<Map />} />
        <Route path="skill/:id" element={<SkillPage />} />
        <Route path="lesson/:id" element={<LessonPage />} />
        <Route path="play" element={<Play />} />
        <Route path="summary" element={<Summary />} />
        <Route path="report" element={<Report />} />
        <Route path="test" element={<TestPage />} />
      </Route>
    </Routes>
  );
}

function TestPage() {
  const { progress, startSession } = useStore();
  const navigate = useNavigate();
  return (
    <div className="screen stack">
      <p className="kicker">Anytime</p>
      <h1>Practice test</h1>
      <p className="lede">Twelve questions, tilted toward skills that are still shaky. Finishing updates the skill map.</p>
      <button
        className="btn primary"
        type="button"
        onClick={() => {
          if (progress.activeSession && !window.confirm("You have a session open. Start the test anyway?")) return;
          startSession(buildTest(progress));
          navigate("/play");
        }}
      >
        Start 12-question test
      </button>
    </div>
  );
}

function Shell() {
  const { theme, toggleTheme } = useStore();
  const location = useLocation();
  const hideNav = location.pathname === "/play";
  return (
    <div className={`app ${hideNav ? "no-nav" : ""}`}>
      <header className="topbar">
        <div className="brand">
          <Mark />
          <span>Linear Coach</span>
        </div>
        <button className="icon-button" type="button" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
          {theme === "dark" ? "Light" : "Dark"}
        </button>
      </header>
      <main>
        <Outlet />
      </main>
      {hideNav ? null : (
      <nav className="nav">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/map">Skills</NavLink>
        <NavLink to="/test">Test</NavLink>
        <NavLink to="/report">Dad</NavLink>
      </nav>
      )}
    </div>
  );
}

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" />
      <path d="M6 22h20M9 24V8" />
      <path d="M8 21 L24 9" className="stroke" />
      <circle cx="24" cy="9" r="2.2" />
    </svg>
  );
}
