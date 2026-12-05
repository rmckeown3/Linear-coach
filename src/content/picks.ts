import { COACH_PICKS, type CoachPick } from "../config.ts";
import { skillById, type SkillId } from "./skills.ts";
import type { Mastery } from "../state/model.ts";

export function pickSkillIds(pick: CoachPick): SkillId[] {
  const ids = pick.skillIds?.length ? pick.skillIds : [pick.skillId];
  return ids;
}

export function pickTitle(pick: CoachPick): string {
  return pickSkillIds(pick)
    .map((id) => skillById(id).name)
    .join(", ");
}

/** Mastered only when every skill in the pick is mastered. Any gap keeps it open. */
export function pickMastery(pick: CoachPick, masteryOf: (skillId: SkillId) => Mastery): Mastery {
  const levels = pickSkillIds(pick).map(masteryOf);
  if (levels.every((level) => level === "mastered")) return "mastered";
  if (levels.some((level) => level === "not-yet")) return "not-yet";
  return "shaky";
}

/** Index of the first pick that is not mastered, or -1 when the list is done or empty. */
export function nextPickIndex(picks: readonly CoachPick[], masteryOf: (skillId: SkillId) => Mastery): number {
  return picks.findIndex((pick) => pickMastery(pick, masteryOf) !== "mastered");
}

export function allPicksMastered(picks: readonly CoachPick[], masteryOf: (skillId: SkillId) => Mastery): boolean {
  return picks.length > 0 && nextPickIndex(picks, masteryOf) === -1;
}

/** Skill the card should open: the first one in the pick that is not mastered. */
export function openSkillId(pick: CoachPick, masteryOf: (skillId: SkillId) => Mastery): SkillId {
  const ids = pickSkillIds(pick);
  return ids.find((id) => masteryOf(id) !== "mastered") ?? ids[0] ?? pick.skillId;
}

export function configuredPicks(): readonly CoachPick[] {
  return COACH_PICKS;
}
