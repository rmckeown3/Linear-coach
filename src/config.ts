import type { SkillId } from "./content/skills.ts";

/**
 * Results sync
 * ------------
 * Paste the Google Apps Script web app URL below to send Brayden's results
 * to the spreadsheet. Leave it as an empty string to keep everything on
 * this phone only (the app skips the network call silently).
 *
 * Setup steps are in the README, section "Results spreadsheet for Dad".
 */
export const RESULTS_ENDPOINT = "";

export const STUDENT_NAME = "Brayden";

/**
 * Coach's picks, in the order he should work them.
 * One entry is one card. `skillIds` groups several skills into that one pick;
 * `skillId` is the skill the card opens when you don't pass a group.
 * An empty list hides the card. Notes are optional.
 */
export type CoachPick = {
  skillId: SkillId;
  skillIds?: SkillId[];
  note?: string;
};

export const COACH_PICKS: CoachPick[] = [
  {
    skillId: "what-is-function",
    skillIds: ["what-is-function", "function-notation", "evaluate-function"],
    note: "Quick wins: what a function is and how f(x) works.",
  },
  {
    skillId: "slope-graph",
    note: "Uphill is positive, downhill is negative.",
  },
  {
    skillId: "slope-intercept",
    note: "In y = mx + b, m is the slope (it rides with x) and b is where the line crosses the y-axis.",
  },
  {
    skillId: "equation-graph",
    note: "Put it together: read the slope and the intercept off the graph.",
  },
];
