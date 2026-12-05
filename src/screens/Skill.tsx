import { Navigate, useNavigate, useParams } from "react-router-dom";
import { MISCONCEPTIONS, type MisconceptionId } from "../content/misconceptions.ts";
import { skillById, type SkillId } from "../content/skills.ts";
import { statusOf } from "../state/model.ts";
import { buildSkillSession } from "../state/session.ts";
import { useStore } from "../state/store.tsx";
import { Status } from "./Map.tsx";

export function SkillPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { progress, startSession } = useStore();
  const skillId = id as SkillId;
  const known = skillId && progress.skills[skillId];
  if (!known) return <Navigate to="/map" replace />;
  const skill = skillById(skillId);
  const status = statusOf(known);
  const top = Object.entries(known.misconceptions).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0];

  function launch(activity: "practice" | "mastery") {
    if (progress.activeSession && !window.confirm("You have a session open. Start a new one anyway?")) return;
    startSession(buildSkillSession(skillId, activity));
    navigate("/play");
  }

  return (
    <div className="screen stack">
      <p className="kicker">{skill.cluster}</p>
      <div className="row spread">
        <h1>{skill.name}</h1>
        <Status status={status} />
      </div>
      <p className="lede">{skill.blurb}</p>
      <p className="muted tiny">Common Core {skill.standards}</p>
      <section className="card stack tight">
        <div className="row spread"><span>Attempts</span><strong>{known.attempts}</strong></div>
        <div className="row spread"><span>Correct</span><strong>{known.correct}</strong></div>
        {top?.[0] ? (
          <p className="muted">Most often: {MISCONCEPTIONS[top[0] as MisconceptionId]?.title ?? top[0]} ({top[1]})</p>
        ) : (
          <p className="muted">No pattern of misses saved yet.</p>
        )}
      </section>
      <button className="btn secondary" type="button" onClick={() => navigate(`/lesson/${skill.id}`)}>Read the lesson</button>
      <button className="btn primary" type="button" onClick={() => launch("practice")}>Guided practice<small>4 new questions, hints on</small></button>
      <button className="btn secondary" type="button" onClick={() => launch("mastery")}>Mastery check<small>4 of 5 locks this in</small></button>
    </div>
  );
}
