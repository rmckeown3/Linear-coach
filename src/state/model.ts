import type { GradeResult } from "../content/types.ts";
import type { MisconceptionId } from "../content/misconceptions.ts";
import { SKILLS, type SkillId } from "../content/skills.ts";
import type { Question } from "../content/types.ts";
import type { ResultRecord } from "./sync.ts";

export type Mastery = "mastered" | "shaky" | "not-yet";
export type ActivityType = "diagnostic" | "practice" | "mastery" | "test" | "quick";

export interface SkillState {
  recent: boolean[];
  correct: number;
  attempts: number;
  misconceptions: Partial<Record<MisconceptionId, number>>;
  timeSec: number;
}

export interface AttemptRecord {
  skillId: SkillId;
  prompt: string;
  studentAnswer: string;
  correctAnswer: string;
  correct: boolean;
  misconception: MisconceptionId | null;
}

export interface SessionState {
  id: string;
  activity: ActivityType;
  title: string;
  skillIds: SkillId[];
  questions: Question[];
  index: number;
  phase: "answer" | "feedback";
  feedback: GradeResult | null;
  results: AttemptRecord[];
  hintOpen: boolean;
  startedAt: number;
}

export interface HistoryItem {
  timestamp: string;
  activity: ActivityType;
  title: string;
  score: number;
  total: number;
  timeSpentSec: number;
}

export interface LastResult {
  title: string;
  activity: ActivityType;
  score: number;
  total: number;
  xpGained: number;
  passed: boolean | null;
  focus: SkillId[];
}

export interface Progress {
  version: 1;
  xp: number;
  streak: number;
  lastActiveDate: string;
  totalTimeSec: number;
  questionsAnswered: number;
  diagnosticDone: boolean;
  skills: Record<SkillId, SkillState>;
  activeSession: SessionState | null;
  history: HistoryItem[];
  lastResult: LastResult | null;
  syncQueue: ResultRecord[];
}

export function emptySkill(): SkillState {
  return { recent: [], correct: 0, attempts: 0, misconceptions: {}, timeSec: 0 };
}

export function freshProgress(): Progress {
  const skills = {} as Record<SkillId, SkillState>;
  for (const skill of SKILLS) skills[skill.id] = emptySkill();
  return {
    version: 1,
    xp: 0,
    streak: 0,
    lastActiveDate: "",
    totalTimeSec: 0,
    questionsAnswered: 0,
    diagnosticDone: false,
    skills,
    activeSession: null,
    history: [],
    lastResult: null,
    syncQueue: [],
  };
}

export function statusOf(skill: SkillState): Mastery {
  const recent = skill.recent.slice(-5);
  if (recent.length === 0) return "not-yet";
  const accuracy = recent.filter(Boolean).length / recent.length;
  if (recent.length >= 4 && accuracy >= 0.8) return "mastered";
  if (accuracy >= 0.5) return "shaky";
  return "not-yet";
}

const LEVELS = ["Getting started", "Plotting", "Finding slope", "Reading lines", "Building equations", "Steady", "Sharp", "Reliable", "Dialed in", "Linear"];

export function levelInfo(xp: number): { level: number; name: string; into: number; span: number } {
  const level = Math.floor(xp / 100) + 1;
  const name = LEVELS[Math.min(level, LEVELS.length) - 1] ?? "Linear";
  return { level, name, into: xp % 100, span: 100 };
}

export function localDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function touchStreak(progress: Progress, now: Date): { streak: number; lastActiveDate: string; incremented: boolean } {
  const today = localDate(now);
  if (progress.lastActiveDate === today) {
    return { streak: Math.max(progress.streak, 1), lastActiveDate: today, incremented: false };
  }
  const yesterday = localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const streak = progress.lastActiveDate === yesterday ? progress.streak + 1 : 1;
  return { streak, lastActiveDate: today, incremented: streak > progress.streak };
}

export function accuracy(skill: SkillState): number {
  if (skill.attempts === 0) return 0;
  return skill.correct / skill.attempts;
}

export function weakestSkills(progress: Progress, count: number): SkillId[] {
  const ranked = [...SKILLS].sort((a, b) => {
    const order = { "not-yet": 0, shaky: 1, mastered: 2 } as const;
    const diff = order[statusOf(progress.skills[a.id])] - order[statusOf(progress.skills[b.id])];
    if (diff !== 0) return diff;
    return accuracy(progress.skills[a.id]) - accuracy(progress.skills[b.id]);
  });
  const ids = ranked.map((skill) => skill.id);
  const picked: SkillId[] = [];
  while (picked.length < count) {
    const next = ids[picked.length % ids.length];
    if (next) picked.push(next);
  }
  return picked;
}

export interface Completion {
  progress: Progress;
  record: ResultRecord;
}

export function completeSession(progress: Progress, session: SessionState, now = new Date()): Completion {
  const elapsed = Math.max(1, Math.min(45 * 60, Math.round((now.getTime() - session.startedAt) / 1000)));
  const next = structuredClone(progress) as Progress;
  const score = session.results.filter((item) => item.correct).length;
  const total = session.results.length;
  const touched = [...new Set(session.results.map((item) => item.skillId))];
  const share = touched.length ? Math.round(elapsed / touched.length) : 0;
  for (const attempt of session.results) {
    const skill = next.skills[attempt.skillId];
    skill.attempts += 1;
    skill.recent = [...skill.recent, attempt.correct].slice(-12);
    if (attempt.correct) skill.correct += 1;
    if (attempt.misconception && attempt.misconception !== "unsure") {
      skill.misconceptions[attempt.misconception] = (skill.misconceptions[attempt.misconception] ?? 0) + 1;
    }
  }
  for (const skillId of touched) next.skills[skillId].timeSec += share;
  const streak = touchStreak(next, now);
  const passed = session.activity === "mastery" ? total >= 4 && score / total >= 0.8 : null;
  let xp = score * 10;
  if (session.activity === "diagnostic" && total === session.questions.length) xp += 25;
  if (passed) xp += 40;
  if (session.activity === "test") xp += 15;
  if (session.activity === "quick") xp += 10;
  if (streak.incremented) xp += 15;
  next.xp += xp;
  next.streak = streak.streak;
  next.lastActiveDate = streak.lastActiveDate;
  next.totalTimeSec += elapsed;
  next.questionsAnswered += total;
  if (session.activity === "diagnostic" && total === session.questions.length) next.diagnosticDone = true;
  next.activeSession = null;
  next.history = [
    { timestamp: now.toISOString(), activity: session.activity, title: session.title, score, total, timeSpentSec: elapsed },
    ...next.history,
  ].slice(0, 20);
  const focus = weakestSkills(next, 3);
  next.lastResult = { title: session.title, activity: session.activity, score, total, xpGained: xp, passed, focus };
  const mastery = {} as ResultRecord["mastery"];
  for (const skill of SKILLS) mastery[skill.id] = statusOf(next.skills[skill.id]);
  const record: ResultRecord = {
    timestamp: now.toISOString(),
    student: "",
    activityType: session.activity === "quick" ? "practice" : session.activity,
    skills: touched,
    score,
    total,
    missed: session.results
      .filter((item) => !item.correct)
      .map((item) => ({
        prompt: item.prompt,
        studentAnswer: item.studentAnswer,
        correctAnswer: item.correctAnswer,
        misconception: item.misconception ?? "unclassified",
        skill: item.skillId,
      })),
    timeSpentSec: elapsed,
    mastery,
  };
  return { progress: next, record };
}

export function topMisconceptions(progress: Progress, limit = 5): { id: string; count: number }[] {
  const totals = new Map<string, number>();
  for (const skill of Object.values(progress.skills)) {
    for (const [id, count] of Object.entries(skill.misconceptions)) {
      if (!count || id === "unsure" || id === "unclassified") continue;
      totals.set(id, (totals.get(id) ?? 0) + count);
    }
  }
  return [...totals.entries()]
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function formatDuration(seconds: number): string {
  if (seconds > 0 && seconds < 60) return "< 1 min";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}
