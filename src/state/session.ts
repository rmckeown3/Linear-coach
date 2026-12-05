import { diagnosticQuestions, generateQuestion, questionsForSkill } from "../content/generate.ts";
import { makeRng, shuffle } from "../content/rng.ts";
import { SKILLS, type SkillId } from "../content/skills.ts";
import type { Question } from "../content/types.ts";
import { weakestSkills, type ActivityType, type Progress, type SessionState } from "./model.ts";

function session(activity: ActivityType, title: string, skillIds: SkillId[], questions: Question[]): SessionState {
  return {
    id: `${activity}-${Date.now().toString(36)}`,
    activity,
    title,
    skillIds,
    questions,
    index: 0,
    phase: "answer",
    feedback: null,
    results: [],
    hintOpen: false,
    startedAt: Date.now(),
  };
}

export function buildDiagnostic(): SessionState {
  return session("diagnostic", "Diagnostic", SKILLS.map((skill) => skill.id), diagnosticQuestions(Date.now() % 1_000_000_007));
}

export function buildSkillSession(skillId: SkillId, activity: "practice" | "mastery"): SessionState {
  const count = activity === "mastery" ? 5 : 4;
  const skill = SKILLS.find((item) => item.id === skillId);
  const title = activity === "mastery" ? `${skill?.name ?? "Skill"} check` : `${skill?.name ?? "Skill"} practice`;
  return session(activity, title, [skillId], questionsForSkill(skillId, Date.now() % 1_000_000_007, count, activity));
}

export function buildQuick(progress: Progress): SessionState {
  const skills = weakestSkills(progress, 5);
  const seed = Date.now() % 1_000_000_007;
  const questions = skills.map((skillId, index) => generateQuestion(skillId, makeRng((seed + index * 7919) >>> 0), "quick"));
  return session("quick", "5-minute session", skills, questions);
}

export function buildTest(progress: Progress): SessionState {
  const ranked = weakestSkills(progress, SKILLS.length);
  const core = ranked.slice(0, 8);
  const extra = shuffle(makeRng(Date.now() % 1_000_000_007), ranked.slice(8)).slice(0, 4);
  const skills = shuffle(makeRng((Date.now() + 17) % 1_000_000_007), [...core, ...extra]);
  const seed = Date.now() % 1_000_000_007;
  const questions = skills.map((skillId, index) => generateQuestion(skillId, makeRng((seed + index * 104729) >>> 0), "test"));
  return session("test", "Practice test", skills, questions);
}
