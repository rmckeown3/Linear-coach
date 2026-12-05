import { describe, expect, it } from "vitest";
import { COACH_PICKS } from "../config.ts";
import { allPicksMastered, nextPickIndex, openSkillId, pickMastery, pickSkillIds, pickTitle } from "./picks.ts";
import type { Mastery } from "../state/model.ts";
import type { SkillId } from "./skills.ts";

function mastery(map: Partial<Record<SkillId, Mastery>>): (id: SkillId) => Mastery {
  return (id) => map[id] ?? "not-yet";
}

describe("coach picks", () => {
  it("lists the four configured picks in order", () => {
    expect(COACH_PICKS.map((pick) => pick.skillId)).toEqual([
      "what-is-function",
      "slope-graph",
      "slope-intercept",
      "equation-graph",
    ]);
    expect(pickSkillIds(COACH_PICKS[0]!)).toEqual(["what-is-function", "function-notation", "evaluate-function"]);
    expect(pickTitle(COACH_PICKS[0]!)).toContain("Function notation");
    expect(COACH_PICKS[1]?.note).toMatch(/downhill is negative/);
  });

  it("marks a group mastered only when every skill in it is", () => {
    const group = COACH_PICKS[0]!;
    expect(
      pickMastery(group, mastery({ "what-is-function": "mastered", "function-notation": "shaky", "evaluate-function": "shaky" })),
    ).toBe("shaky");
    expect(
      pickMastery(
        group,
        mastery({
          "what-is-function": "mastered",
          "function-notation": "mastered",
          "evaluate-function": "mastered",
        }),
      ),
    ).toBe("mastered");
  });

  it("points at the first unfinished pick and the first unfinished skill inside it", () => {
    const done = mastery({
      "what-is-function": "mastered",
      "function-notation": "mastered",
      "evaluate-function": "mastered",
      "slope-graph": "not-yet",
    });
    expect(nextPickIndex(COACH_PICKS, done)).toBe(1);
    expect(openSkillId(COACH_PICKS[0]!, done)).toBe("what-is-function");
    expect(openSkillId(COACH_PICKS[0]!, mastery({ "what-is-function": "mastered" }))).toBe("function-notation");
    expect(allPicksMastered(COACH_PICKS, done)).toBe(false);
    expect(allPicksMastered([], done)).toBe(false);
  });
});
