import { Link } from "react-router-dom";
import { skillById } from "../content/skills.ts";
import { useStore } from "../state/store.tsx";

export function Summary() {
  const { progress } = useStore();
  const result = progress.lastResult;
  if (!result) {
    return (
      <div className="screen stack">
        <h1>No session yet</h1>
        <Link className="btn primary" to="/">Back home</Link>
      </div>
    );
  }
  const passed = result.passed === true;
  const failedCheck = result.passed === false;
  return (
    <div className="screen stack">
      <p className="kicker">{result.title}</p>
      <h1>{result.score} / {result.total}</h1>
      <p className="lede">
        {passed
          ? "That's a pass. The skill map should show this one as mastered if the recent run is solid."
          : failedCheck
            ? "Not locked in yet. The lesson is short — then run the check again."
            : `+${result.xpGained} XP. The map updated from this session.`}
      </p>
      <section className="card stack tight">
        <h2>Work these next</h2>
        {result.focus.map((id) => (
          <Link key={id} to={`/skill/${id}`}>{skillById(id).name}</Link>
        ))}
      </section>
      <Link className="btn primary" to="/map">Open the skill map</Link>
      <Link className="btn secondary" to="/report">Report for Dad</Link>
    </div>
  );
}
