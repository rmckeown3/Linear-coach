import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { grade } from "../content/grade.ts";
import { skillById } from "../content/skills.ts";
import { plain } from "../content/text.ts";
import type { StudentResponse } from "../content/types.ts";
import { useStore } from "../state/store.tsx";
import { CoordPlane, StimulusView } from "../ui/Graph.tsx";
import { Keypad } from "../ui/Keypad.tsx";
import { RichText } from "../ui/MathText.tsx";

export function Play() {
  const { progress, patchSession, finishSession, discardSession } = useStore();
  const session = progress.activeSession;
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const leaving = useRef(false);
  const [text, setText] = useState("");
  const [choice, setChoice] = useState<string | null>(null);
  const [points, setPoints] = useState<{ x: number; y: number }[]>([]);
  const [sx, setSx] = useState(0);
  const [sy, setSy] = useState(0);

  useEffect(() => {
    setText("");
    setChoice(null);
    setPoints([]);
    setSx(0);
    setSy(0);
    window.scrollTo({ top: 0 });
  }, [session?.id, session?.index]);

  if (!session) return leaving.current ? null : <Navigate to="/" replace />;
  const active = session;
  const question = active.questions[active.index];
  if (!question) return <Navigate to="/" replace />;
  const plotInput = question.input.type === "plot" ? question.input : null;
  const skill = skillById(question.skillId);
  const hints = active.activity === "practice" || active.activity === "quick";
  const feedback = active.phase === "feedback" ? active.feedback : null;

  function response(unsure = false): StudentResponse | null {
    if (unsure) return { type: "unsure" };
    if (question.input.type === "mc") return choice ? { type: "choice", id: choice } : null;
    if (question.input.type === "plot") return { type: "points", points };
    return { type: "text", text };
  }

  function check(unsure = false) {
    const answer = response(unsure);
    if (!answer) return;
    patchSession({ phase: "feedback", feedback: grade(question, answer) });
  }

  function next() {
    if (!active.feedback) return;
    const results = [
      ...active.results,
      {
        skillId: question.skillId,
        prompt: plain(question.prompt),
        studentAnswer: plain(active.feedback.studentAnswerText),
        correctAnswer: plain(active.feedback.correctAnswerText),
        correct: active.feedback.correct,
        misconception: active.feedback.misconception,
      },
    ];
    if (active.index + 1 >= active.questions.length) {
      leaving.current = true;
      finishSession({ ...active, results });
      navigate("/summary");
      return;
    }
    patchSession({ results, index: active.index + 1, phase: "answer", feedback: null, hintOpen: false });
  }

  function exit() {
    if (active.results.length === 0 && active.phase === "answer") {
      discardSession();
      navigate("/");
      return;
    }
    if (window.confirm("Leave this session open so you can resume it?")) navigate("/");
  }

  const correctId = question.spec.kind === "mc" ? question.spec.correctId : "";

  return (
    <div className="screen stack play">
      <div className="row spread">
        <button className="text-btn" type="button" onClick={exit}>Close</button>
        <span className="muted">{active.index + 1} / {active.questions.length}</span>
      </div>
      <div className="bar" aria-hidden="true"><span style={{ width: `${(active.index / active.questions.length) * 100}%` }} /></div>
      <p className="kicker">{active.title} · {skill.name}</p>
      <h1 className="prompt"><RichText text={question.prompt} /></h1>
      <StimulusView stimulus={question.stimulus} showTriangle={active.hintOpen} />
      {plotInput ? (
        <div className="stack tight">
          <CoordPlane
            interactive
            xMin={plotInput.xMin}
            xMax={plotInput.xMax}
            yMin={plotInput.yMin}
            yMax={plotInput.yMax}
            selected={points}
            maxPoints={plotInput.maxPoints}
            onChange={feedback ? undefined : setPoints}
            label="Tap the grid to plot points"
          />
          <p className="muted">{points.length ? `Selected ${points.map((point) => `(${point.x}, ${point.y})`).join(" and ")}` : "Tap two lattice points, or use the steppers."}</p>
          <div className="steppers">
            <Stepper label="x" value={sx} min={plotInput.xMin} max={plotInput.xMax} onChange={setSx} />
            <Stepper label="y" value={sy} min={plotInput.yMin} max={plotInput.yMax} onChange={setSy} />
            <button
              className="btn secondary"
              type="button"
              disabled={Boolean(feedback)}
              onClick={() => {
                const nextPoints = points.some((point) => point.x === sx && point.y === sy)
                  ? points.filter((point) => point.x !== sx || point.y !== sy)
                  : [...points, { x: sx, y: sy }].slice(-plotInput.maxPoints);
                setPoints(nextPoints);
              }}
            >
              Plot ({sx}, {sy})
            </button>
          </div>
        </div>
      ) : null}
      {question.input.type === "mc" ? (
        <div className="stack tight">
          {question.input.choices.map((option) => {
            const picked = choice === option.id;
            const klass = feedback
              ? option.id === correctId
                ? "right"
                : picked
                  ? "wrong"
                  : ""
              : picked
                ? "selected"
                : "";
            return (
              <button key={option.id} type="button" className={`choice ${klass}`} disabled={Boolean(feedback)} onClick={() => setChoice(option.id)}>
                <RichText text={option.label} />
              </button>
            );
          })}
        </div>
      ) : null}
      {question.input.type === "text" ? (
        <div className="stack tight">
          <input
            ref={inputRef}
            className="field"
            value={text}
            disabled={Boolean(feedback)}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            inputMode={question.input.keypad === "equation" ? "text" : "text"}
            placeholder={question.input.keypad === "equation" ? "y = 2x + 3" : "Your answer"}
            aria-label="Answer"
            onChange={(event) => setText(event.target.value)}
          />
          {feedback ? null : <Keypad kind={question.input.keypad} inputRef={inputRef} value={text} onChange={setText} />}
        </div>
      ) : null}
      {active.hintOpen ? <p className="hint"><RichText text={question.hint} /></p> : null}
      {feedback ? (
        <section className={`feedback ${feedback.correct ? "good" : "bad"}`}>
          <strong>{feedback.title}</strong>
          <p><RichText text={feedback.message} /></p>
          {feedback.correct ? null : (
            <p><span className="muted">Correct answer: </span><RichText text={feedback.correctAnswerText} /></p>
          )}
          <details>
            <summary>Show the steps</summary>
            <ol className="steps">
              {question.steps.map((step) => <li key={step}><RichText text={step} /></li>)}
            </ol>
          </details>
        </section>
      ) : null}
      <div className="dock">
        {feedback ? (
          <button className="btn primary" type="button" onClick={next}>{active.index + 1 >= active.questions.length ? "See results" : "Next"}</button>
        ) : (
          <>
            <button className="btn primary" type="button" onClick={() => check(false)}>Check</button>
            <div className="row">
              {hints ? (
                <button className="btn ghost" type="button" onClick={() => patchSession({ hintOpen: !active.hintOpen })}>
                  {active.hintOpen ? "Hide hint" : "Hint"}
                </button>
              ) : null}
              <button className="btn ghost" type="button" onClick={() => check(true)}>Not sure</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <div className="stepper">
      <span>{label}</span>
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} aria-label={`Decrease ${label}`}>−</button>
      <strong>{value}</strong>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} aria-label={`Increase ${label}`}>+</button>
    </div>
  );
}
