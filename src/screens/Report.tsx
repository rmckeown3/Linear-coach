import { useState } from "react";
import { RESULTS_ENDPOINT, STUDENT_NAME } from "../config.ts";
import { MISCONCEPTIONS, type MisconceptionId } from "../content/misconceptions.ts";
import { SKILLS } from "../content/skills.ts";
import { formatDuration, levelInfo, statusOf, topMisconceptions } from "../state/model.ts";
import { useStore } from "../state/store.tsx";
import { Status } from "./Map.tsx";

export function Report() {
  const { progress, resetProgress } = useStore();
  const [note, setNote] = useState("");
  const level = levelInfo(progress.xp);
  const misses = topMisconceptions(progress, 5);
  const text = reportText(progress, level);

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: `Linear Coach · ${STUDENT_NAME}`, text });
        setNote("Shared.");
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setNote("Copied. Paste it into a text.");
    } catch {
      setNote("Copy didn't work on this browser. The report is on the screen.");
    }
  }

  return (
    <div className="screen stack">
      <p className="kicker">Report for Dad</p>
      <h1>{STUDENT_NAME}</h1>
      <p className="lede">Algebra 1 · linear functions. Saved on this phone{RESULTS_ENDPOINT ? ", and sent to the results sheet after each session." : ". Spreadsheet sync is off until a results URL is added."}</p>
      <div className="stats">
        <div><strong>{progress.streak}</strong><span>Day streak</span></div>
        <div><strong>{formatDuration(progress.totalTimeSec)}</strong><span>Practiced</span></div>
        <div><strong>{level.level}</strong><span>{level.name}</span></div>
      </div>
      <button className="btn primary" type="button" onClick={() => void share()}>Share report</button>
      {note ? <p className="hint">{note}</p> : null}
      <section className="stack tight">
        <h2>Frequent misses</h2>
        {misses.length === 0 ? <p className="muted">None saved yet. They show up after missed questions.</p> : null}
        {misses.map((miss) => {
          const info = MISCONCEPTIONS[miss.id as MisconceptionId];
          return (
            <article key={miss.id} className="card">
              <div className="row spread"><strong>{info?.title ?? miss.id}</strong><span>{miss.count}</span></div>
              <p>{info?.plain}</p>
            </article>
          );
        })}
      </section>
      <section className="stack tight">
        <h2>Every skill</h2>
        {SKILLS.map((skill) => {
          const state = progress.skills[skill.id];
          return (
            <div key={skill.id} className="skill-row static">
              <span>
                <strong>{skill.name}</strong>
                <small>{state.attempts ? `${state.correct}/${state.attempts} · ${formatDuration(state.timeSec)}` : "Not practiced yet"}</small>
              </span>
              <Status status={statusOf(state)} />
            </div>
          );
        })}
      </section>
      {progress.history.length ? (
        <section className="stack tight">
          <h2>Recent sessions</h2>
          {progress.history.slice(0, 6).map((item) => (
            <div key={item.timestamp} className="row spread card">
              <span>{item.title}<small className="block">{new Date(item.timestamp).toLocaleString()}</small></span>
              <strong>{item.score}/{item.total}</strong>
            </div>
          ))}
        </section>
      ) : null}
      <button
        className="btn ghost danger"
        type="button"
        onClick={() => {
          if (window.confirm("Erase all progress on this phone?")) resetProgress();
        }}
      >
        Reset progress on this phone
      </button>
    </div>
  );
}

function reportText(progress: ReturnType<typeof useStore>["progress"], level: ReturnType<typeof levelInfo>): string {
  const lines = [
    `Linear Coach report for ${STUDENT_NAME}`,
    `Level ${level.level} (${level.name}) · ${progress.xp} XP`,
    `${progress.streak} day streak · ${formatDuration(progress.totalTimeSec)} practiced · ${progress.questionsAnswered} questions`,
    "",
    "Skills:",
  ];
  for (const skill of SKILLS) {
    const state = progress.skills[skill.id];
    const status = statusOf(state);
    lines.push(`${status === "not-yet" ? "not yet" : status} · ${skill.name} · ${state.correct}/${state.attempts}`);
  }
  const misses = topMisconceptions(progress, 5);
  if (misses.length) {
    lines.push("", "Most frequent misses:");
    for (const miss of misses) {
      const info = MISCONCEPTIONS[miss.id as MisconceptionId];
      lines.push(`${info?.title ?? miss.id} (${miss.count}) — ${info?.plain ?? ""}`);
    }
  }
  return lines.join("\n");
}
