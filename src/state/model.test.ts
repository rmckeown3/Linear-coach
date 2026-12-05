import { describe, expect, it } from "vitest";
import type { SessionState } from "./model.ts";
import { completeSession, freshProgress, statusOf, touchStreak } from "./model.ts";

function session(correct: boolean[], activity: SessionState["activity"] = "practice"): SessionState {
  return {
    id: "session",
    activity,
    title: activity,
    skillIds: ["slope-points"],
    questions: correct.map((_, index) => ({ id: `q${index}` })) as SessionState["questions"],
    index: correct.length,
    phase: "answer",
    feedback: null,
    hintOpen: false,
    startedAt: Date.parse("2026-05-02T18:00:00"),
    results: correct.map((ok) => ({
      skillId: "slope-points" as const,
      prompt: "Slope through (1, 2) and (4, 8)?",
      studentAnswer: ok ? "2" : "1/2",
      correctAnswer: "2",
      correct: ok,
      misconception: ok ? null : ("rise-run-flipped" as const),
    })),
  };
}

describe("progress", () => {
  it("classifies not-yet, shaky, and mastered from recent answers", () => {
    const progress = freshProgress();
    expect(statusOf(progress.skills["slope-points"])).toBe("not-yet");
    const one = completeSession(progress, session([true]), new Date(2026, 4, 2, 18));
    expect(statusOf(one.progress.skills["slope-points"])).toBe("shaky");
    const miss = completeSession(progress, session([false]), new Date(2026, 4, 2, 18));
    expect(statusOf(miss.progress.skills["slope-points"])).toBe("not-yet");
    expect(miss.progress.skills["slope-points"].misconceptions["rise-run-flipped"]).toBe(1);
    const mastered = completeSession(progress, session([true, true, true, true], "mastery"), new Date(2026, 4, 2, 18));
    expect(statusOf(mastered.progress.skills["slope-points"])).toBe("mastered");
    expect(mastered.progress.lastResult?.passed).toBe(true);
    expect(mastered.record.score).toBe(4);
    expect(mastered.record.missed).toHaveLength(0);
    expect(mastered.record.mastery["slope-points"]).toBe("mastered");
  });

  it("increments a streak on a new day and keeps it the same day", () => {
    const first = completeSession(freshProgress(), session([true]), new Date(2026, 4, 2, 20));
    expect(first.progress.streak).toBe(1);
    const sameDay = completeSession(first.progress, session([true]), new Date(2026, 4, 2, 21));
    expect(sameDay.progress.streak).toBe(1);
    const nextDay = completeSession(sameDay.progress, session([true]), new Date(2026, 4, 3, 16));
    expect(nextDay.progress.streak).toBe(2);
    const skipped = touchStreak(nextDay.progress, new Date(2026, 4, 6, 16));
    expect(skipped.streak).toBe(1);
  });
});
