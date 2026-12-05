import { useNavigate } from "react-router-dom";
import { STUDENT_NAME } from "../config.ts";
import { SKILLS } from "../content/skills.ts";
import { levelInfo, statusOf } from "../state/model.ts";
import { buildDiagnostic, buildQuick, buildTest } from "../state/session.ts";
import { useStore } from "../state/store.tsx";
import { CoachPicks } from "../ui/CoachPicks.tsx";

export function Home() {
  const { progress, startSession } = useStore();
  const navigate = useNavigate();
  const level = levelInfo(progress.xp);
  const counts = { mastered: 0, shaky: 0, "not-yet": 0 };
  for (const skill of SKILLS) counts[statusOf(progress.skills[skill.id])] += 1;
  const focus = SKILLS.find((skill) => statusOf(progress.skills[skill.id]) !== "mastered") ?? SKILLS[0];

  function launch(session: ReturnType<typeof buildDiagnostic>) {
    if (progress.activeSession && !window.confirm("You have a session open. Start a new one anyway?")) return;
    startSession(session);
    navigate("/play");
  }

  return (
    <div className="screen stack">
      <p className="kicker">Algebra 1 · Linear functions</p>
      <h1>Hey {STUDENT_NAME}.</h1>
      <p className="lede">We'll find the exact piece of linear functions that's slipping, teach that piece, and check it again.</p>
      <CoachPicks progress={progress} />
      <section className="card level-card">
        <div className="row spread">
          <div>
            <strong>Level {level.level}</strong>
            <div className="muted">{level.name}</div>
          </div>
          <div className="streak">{progress.streak > 0 ? `${progress.streak} day streak` : "Start a streak"}</div>
        </div>
        <div className="bar" aria-hidden="true"><span style={{ width: `${level.into}%` }} /></div>
        <div className="muted tiny">{level.into} / {level.span} XP to the next level</div>
      </section>
      <div className="stats">
        <div><strong>{counts.mastered}</strong><span>Mastered</span></div>
        <div><strong>{counts.shaky}</strong><span>Shaky</span></div>
        <div><strong>{counts["not-yet"]}</strong><span>Not yet</span></div>
      </div>
      {progress.activeSession ? (
        <button className="btn primary" type="button" onClick={() => navigate("/play")}>
          Resume {progress.activeSession.title}
        </button>
      ) : null}
      {!progress.diagnosticDone ? (
        <button className="btn primary" type="button" onClick={() => launch(buildDiagnostic())}>
          Start diagnostic
          <small>One question from each skill. You can leave and come back.</small>
        </button>
      ) : (
        <button className="btn primary" type="button" onClick={() => navigate(`/skill/${focus?.id ?? "slope-points"}`)}>
          Continue with {focus?.name}
          <small>This is the next skill worth your time.</small>
        </button>
      )}
      <button className="btn secondary" type="button" onClick={() => launch(buildQuick(progress))}>
        5-minute session
      </button>
      <div className="row">
        <button className="btn ghost" type="button" onClick={() => launch(buildTest(progress))}>Practice test</button>
        {progress.diagnosticDone ? (
          <button className="btn ghost" type="button" onClick={() => launch(buildDiagnostic())}>Retake diagnostic</button>
        ) : null}
      </div>
    </div>
  );
}
