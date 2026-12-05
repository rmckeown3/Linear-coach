import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CLUSTERS, SKILLS } from "../content/skills.ts";
import { statusOf, type Mastery } from "../state/model.ts";
import { useStore } from "../state/store.tsx";
import { CoachPicks } from "../ui/CoachPicks.tsx";

const FILTERS = ["all", "not-yet", "shaky", "mastered"] as const;

export function Map() {
  const { progress } = useStore();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");

  return (
    <div className="screen stack">
      <p className="kicker">Skill map</p>
      <h1>Where you stand</h1>
      <CoachPicks progress={progress} />
      <div className="filters">
        {FILTERS.map((item) => (
          <button key={item} type="button" className={filter === item ? "on" : ""} onClick={() => setFilter(item)}>
            {item === "all" ? "All" : item === "not-yet" ? "Not yet" : item === "shaky" ? "Shaky" : "Mastered"}
          </button>
        ))}
      </div>
      {CLUSTERS.map((cluster) => {
        const skills = SKILLS.filter((skill) => skill.cluster === cluster).filter((skill) => {
          if (filter === "all") return true;
          return statusOf(progress.skills[skill.id]) === filter;
        });
        if (!skills.length) return null;
        return (
          <section key={cluster} className="stack tight">
            <h2>{cluster}</h2>
            {skills.map((skill) => {
              const state = progress.skills[skill.id];
              const status = statusOf(state);
              return (
                <button key={skill.id} type="button" className="skill-row" onClick={() => navigate(`/skill/${skill.id}`)}>
                  <span>
                    <strong>{skill.name}</strong>
                    <small>{state.attempts ? `${state.correct}/${state.attempts} correct` : "Not practiced yet"}</small>
                  </span>
                  <Status status={status} />
                </button>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

export function Status({ status }: { status: Mastery }) {
  const label = status === "not-yet" ? "Not yet" : status === "shaky" ? "Shaky" : "Mastered";
  return <span className={`pill ${status}`}>{label}</span>;
}
