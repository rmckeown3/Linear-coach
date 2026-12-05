import { useNavigate } from "react-router-dom";
import { COACH_PICKS } from "../config.ts";
import { allPicksMastered, nextPickIndex, openSkillId, pickMastery, pickSkillIds } from "../content/picks.ts";
import { skillById, type SkillId } from "../content/skills.ts";
import { statusOf, type Mastery, type Progress } from "../state/model.ts";

function Pill({ status }: { status: Mastery }) {
  const label = status === "not-yet" ? "Not yet" : status === "shaky" ? "Shaky" : "Mastered";
  return <span className={`pill ${status}`}>{label}</span>;
}

export function CoachPicks({ progress }: { progress: Progress }) {
  const navigate = useNavigate();
  if (COACH_PICKS.length === 0) return null;
  const masteryOf = (skillId: SkillId): Mastery => statusOf(progress.skills[skillId]);
  const next = nextPickIndex(COACH_PICKS, masteryOf);
  const done = allPicksMastered(COACH_PICKS, masteryOf);

  return (
    <section className="card coach-picks stack tight" aria-label="Coach's picks">
      <p className="kicker">Coach's picks</p>
      {done ? <p className="coach-done">All picks done, nice work.</p> : null}
      <ol className="coach-list">
        {COACH_PICKS.map((pick, index) => {
          const ids = pickSkillIds(pick);
          const level = pickMastery(pick, masteryOf);
          const isNext = index === next;
          const mastered = level === "mastered";
          return (
            <li key={pick.skillId}>
              <button type="button" className={`coach-pick ${isNext ? "next" : ""}`} onClick={() => navigate(`/skill/${openSkillId(pick, masteryOf)}`)}>
                <span className="coach-index" aria-hidden="true">{mastered ? "✓" : index + 1}</span>
                <span className="coach-copy">
                  {isNext ? <span className="coach-next">Do this next</span> : null}
                  <span className="coach-skills">
                    {ids.map((id) => (
                      <span key={id} className="coach-skill">
                        <strong>{skillById(id).name}</strong>
                        <Pill status={masteryOf(id)} />
                      </span>
                    ))}
                  </span>
                  {pick.note ? <small>{pick.note}</small> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
