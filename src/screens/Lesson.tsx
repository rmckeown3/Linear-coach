import { Navigate, useNavigate, useParams } from "react-router-dom";
import { LESSONS } from "../content/lessons.ts";
import type { SkillId } from "../content/skills.ts";
import { skillById } from "../content/skills.ts";
import { buildSkillSession } from "../state/session.ts";
import { useStore } from "../state/store.tsx";
import { StimulusView } from "../ui/Graph.tsx";
import { RichText } from "../ui/MathText.tsx";

export function LessonPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { progress, startSession } = useStore();
  const lesson = LESSONS[id as SkillId];
  if (!lesson) return <Navigate to="/map" replace />;
  const skill = skillById(lesson.skillId);

  function practice() {
    if (progress.activeSession && !window.confirm("You have a session open. Start practice anyway?")) return;
    startSession(buildSkillSession(lesson.skillId, "practice"));
    navigate("/play");
  }

  return (
    <div className="screen stack">
      <p className="kicker">{lesson.minutes} min read · {skill.cluster}</p>
      <h1>{skill.name}</h1>
      <p className="lede">{lesson.idea}</p>
      {lesson.paragraphs.map((paragraph) => (
        <p key={paragraph}><RichText text={paragraph} /></p>
      ))}
      <StimulusView stimulus={lesson.stimulus} showTriangle />
      <section className="card stack">
        <p className="kicker">Worked example</p>
        <p><RichText text={lesson.examplePrompt} /></p>
        <ol className="steps">
          {lesson.exampleSteps.map((step) => (
            <li key={step}><RichText text={step} /></li>
          ))}
        </ol>
        <p><strong>Answer: </strong><RichText text={lesson.exampleAnswer} /></p>
      </section>
      <section className="stack tight">
        <h2>Watch for these</h2>
        {lesson.watchouts.map((item) => (
          <article key={item.title} className="card">
            <strong>{item.title}</strong>
            <p>{item.detail}</p>
          </article>
        ))}
      </section>
      <button className="btn primary" type="button" onClick={practice}>Practice this</button>
    </div>
  );
}
