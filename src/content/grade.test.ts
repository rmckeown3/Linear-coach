import { describe, expect, it } from "vitest";
import { lineFromSlope, lineFromVertical, pointOnLine } from "../math/format.ts";
import { linesEquivalent, parseEquation } from "../math/parse.ts";
import { rat, rAdd, rDiv, rEq, rIsZero, rMul, rNeg, type Rational } from "../math/rational.ts";
import { diagnoseLine, diagnoseValue, grade, lineThrough } from "./grade.ts";
import { diagnosticQuestions, generateQuestion, questionsForSkill } from "./generate.ts";
import { makeRng } from "./rng.ts";
import { SKILLS } from "./skills.ts";
import type { LineSpec, Question, StudentResponse, ValueSpec } from "./types.ts";

function text(value: string): StudentResponse {
  return { type: "text", text: value };
}

describe("classic mistakes", () => {
  it("diagnoses slope from two points", () => {
    const spec: ValueSpec = { kind: "value", value: rat(2), context: "slope-points", m: rat(2) };
    expect(diagnoseValue(spec, rat(2))).toBeNull();
    expect(diagnoseValue(spec, rat(1, 2))).toBe("rise-run-flipped");
    expect(diagnoseValue(spec, rat(-2))).toBe("subtraction-order");
  });

  it("diagnoses slope sign from a graph separately from subtraction order", () => {
    const spec: ValueSpec = { kind: "value", value: rat(-3), context: "slope-graph", m: rat(-3) };
    expect(diagnoseValue(spec, rat(3))).toBe("slope-sign");
    expect(diagnoseValue(spec, rat(-1, 3))).toBe("rise-run-flipped");
  });

  it("swaps zero and undefined slope", () => {
    expect(diagnoseValue({ kind: "value", value: null, context: "horizontal" }, rat(0))).toBe("undefined-vs-zero");
    expect(diagnoseValue({ kind: "value", value: rat(0), context: "horizontal", m: rat(0) }, null)).toBe("undefined-vs-zero");
  });

  it("catches m/b swaps, point-slope sign errors, and perpendicular slips", () => {
    const line = lineFromSlope(rat(2), rat(3));
    const spec: LineSpec = { kind: "line", line, form: "any", m: rat(2), b: rat(3), point: { x: 1, y: 5 } };
    expect(diagnoseLine(spec, lineFromSlope(rat(3), rat(2)))).toBe("m-b-confused");
    expect(diagnoseLine(spec, lineFromSlope(rat(-2), rat(3)))).toBe("slope-sign");
    expect(diagnoseLine(spec, lineFromSlope(rat(1, 2), rat(3)))).toBe("rise-run-flipped");
    const pointSpec: LineSpec = { ...spec, form: "point-slope", point: { x: 2, y: -3 }, m: rat(4), b: rat(-11), line: lineFromSlope(rat(4), rat(-11)) };
    const signError = parseEquation("y - 3 = 4(x - 2)");
    expect(signError && diagnoseLine(pointSpec, signError)).toBe("point-slope-sign");
    const perp: ValueSpec = { kind: "value", value: rat(-3, 2), context: "perpendicular", sourceSlope: rat(2, 3) };
    expect(diagnoseValue(perp, rat(2, 3))).toBe("perpendicular-same-slope");
    expect(diagnoseValue(perp, rat(-2, 3))).toBe("perpendicular-sign-only");
    expect(diagnoseValue(perp, rat(3, 2))).toBe("perpendicular-reciprocal-only");
    expect(diagnoseValue(perp, rat(-3, 2))).toBeNull();
  });

  it("accepts equivalent equation forms and fraction spellings through the grader", () => {
    const spec: LineSpec = {
      kind: "line",
      line: lineFromSlope(rat(2), rat(3)),
      form: "any",
      m: rat(2),
      b: rat(3),
    };
    const question: Question = {
      id: "eq",
      skillId: "equation-points",
      prompt: "write it",
      hint: "hint",
      steps: ["a", "b"],
      success: "yes",
      correctText: "[[y = 2x + 3]]",
      stimulus: { type: "none" },
      input: { type: "text", keypad: "equation" },
      spec,
      model: text("y = 2x + 3"),
    };
    for (const answer of ["y=2x+3", "y = 3 + 2x", "y=2*x+3", "2x - y = -3", "4x - 2y = -6", "y = 2.0x + 3"]) {
      expect(grade(question, text(answer)).correct, answer).toBe(true);
    }
    expect(grade(question, text("y = 3x + 2")).misconception).toBe("m-b-confused");

    const slope: Question = {
      ...question,
      skillId: "slope-points",
      input: { type: "text", keypad: "slope" },
      spec: { kind: "value", value: rat(-1, 2), context: "slope-points", m: rat(-1, 2) },
      correctText: "[[-1/2]]",
    };
    for (const answer of ["-1/2", "1/-2", "-0.5", "-.5", "-2/4", "-(1/2)"]) {
      expect(grade(slope, text(answer)).correct, answer).toBe(true);
    }
    expect(grade(slope, text("f(-3)=-1/2")).correct).toBe(false);
    expect(grade({ ...slope, spec: { kind: "value", value: rat(-11), context: "evaluate", m: rat(2), b: rat(-5), input: rat(-3) } }, text("f(-3)=-11")).correct).toBe(true);
  });

  it("requires the requested form when the question names one", () => {
    const line = lineFromSlope(rat(1, 2), rat(3));
    const standard: Question = {
      id: "std",
      skillId: "standard-form",
      prompt: "standard",
      hint: "hint",
      steps: ["a", "b"],
      success: "yes",
      correctText: "standard",
      stimulus: { type: "none" },
      input: { type: "text", keypad: "equation" },
      spec: { kind: "line", line, form: "standard", m: rat(1, 2), b: rat(3) },
      model: text("x - 2y = -6"),
    };
    expect(grade(standard, text("x - 2y = -6")).correct).toBe(true);
    expect(grade(standard, text("2x - 4y = -12")).correct).toBe(true);
    expect(grade(standard, text("y = (1/2)x + 3")).misconception).toBe("wrong-form");
    const point: Question = {
      ...standard,
      spec: { kind: "line", line: lineFromSlope(rat(4), rat(-11)), form: "point-slope", m: rat(4), b: rat(-11), point: { x: 2, y: -3 } },
    };
    expect(grade(point, text("y + 3 = 4(x - 2)")).correct).toBe(true);
    expect(grade(point, text("y - 1 = 4(x - 3)")).correct).toBe(true);
    expect(grade(point, text("y = 4x - 11")).misconception).toBe("wrong-form");
  });
});

describe("generated practice", () => {
  const modes = ["practice", "diagnostic", "mastery"] as const;

  it("covers every skill with a correct model answer and real misconception tags", () => {
    for (const skill of SKILLS) {
      const seen = new Set<string>();
      for (const mode of modes) {
        for (let seed = 1; seed <= 12; seed += 1) {
          const question = generateQuestion(skill.id, makeRng(seed * 100 + mode.length), mode);
          expect(question.skillId, skill.id).toBe(skill.id);
          expect(question.steps.length, skill.id).toBeGreaterThanOrEqual(3);
          expect(question.hint.length, skill.id).toBeGreaterThan(8);
          const graded = grade(question, question.model);
          expect(graded.correct, `${skill.id} ${mode} ${seed} ${JSON.stringify(question.model)}`).toBe(true);
          for (const extra of question.alsoAccept ?? []) {
            const result = grade(question, text(extra));
            expect(result.correct, `${skill.id} also ${extra}`).toBe(true);
          }
          collectMisconceptions(question, seen);
        }
      }
      expect(seen.size, `${skill.id}: ${[...seen].join(",")}`).toBeGreaterThanOrEqual(2);
    }
  });

  it("builds a diagnostic with one question per skill", () => {
    const questions = diagnosticQuestions(42);
    expect(questions.map((question) => question.skillId)).toEqual(SKILLS.map((skill) => skill.id));
  });

  it("gives fresh plot points that still lie on the line", () => {
    for (let seed = 1; seed <= 15; seed += 1) {
      const question = generateQuestion("graph-equation", makeRng(seed), "mastery");
      if (question.spec.kind !== "plot") throw new Error("expected plot");
      const points: { x: number; y: number }[] = [];
      for (let x = -4; x <= 4; x += 1) {
        for (let y = -4; y <= 4; y += 1) {
          if (pointOnLine(x, y, question.spec.line)) points.push({ x, y });
        }
      }
      expect(points.length).toBeGreaterThanOrEqual(2);
      const first = points[0];
      const last = points[points.length - 1];
      if (!first || !last) throw new Error("points");
      expect(grade(question, { type: "points", points: [first, last] }).correct).toBe(true);
      if (question.spec.m && !rIsZero(question.spec.m)) {
        const anchor = first;
        const flipped = { x: anchor.x + question.spec.m.d, y: anchor.y - question.spec.m.n };
        if (flipped.x >= -5 && flipped.x <= 5 && flipped.y >= -5 && flipped.y <= 5 && (flipped.x !== anchor.x || flipped.y !== anchor.y)) {
          const result = grade(question, { type: "points", points: [anchor, flipped] });
          expect(result.correct).toBe(false);
          expect(["slope-sign", "subtraction-order", "rise-run-flipped"]).toContain(result.misconception);
        }
      }
    }
  });

  it("does not run out of questions for a skill", () => {
    const batch = questionsForSkill("slope-points", 7, 8, "practice");
    expect(new Set(batch.map((question) => question.prompt)).size).toBeGreaterThan(1);
    expect(batch.every((question) => grade(question, question.model).correct)).toBe(true);
  });
});

function collectMisconceptions(question: Question, seen: Set<string>): void {
  if (question.spec.kind === "mc") {
    for (const info of Object.values(question.spec.wrong)) seen.add(info.misconception);
    return;
  }
  if (question.spec.kind === "value") {
    for (const candidate of valueCandidates(question.spec)) {
      if (question.spec.value && candidate && rEq(question.spec.value, candidate)) continue;
      if (question.spec.value === null && candidate === null) continue;
      const id = diagnoseValue(question.spec, candidate);
      if (id) seen.add(id);
    }
    return;
  }
  if (question.spec.kind === "line") {
    const spec = question.spec;
    const m = spec.m;
    const b = spec.b;
    if (m === null) {
      const horizontal = lineFromSlope(rat(0), rat(spec.point?.y ?? 1));
      const id = diagnoseLine(spec, horizontal);
      if (id) seen.add(id);
      return;
    }
    if (m && b) {
      const pool = [lineFromSlope(rNeg(m), b), lineFromSlope(m, rNeg(b))];
      if (!rIsZero(m)) pool.push(lineFromSlope(rDiv(rat(1), m), b));
      if (!rEq(m, b)) pool.push(lineFromSlope(b, m));
      pool.push(lineFromVertical(spec.point?.x ?? 2));
      for (const candidate of pool) {
        if (linesEquivalent(candidate, spec.line)) continue;
        const id = diagnoseLine(spec, candidate);
        if (id) seen.add(id);
      }
    }
    return;
  }
  if (question.spec.kind === "plot" && question.spec.m && question.spec.b && !rIsZero(question.spec.m)) {
    const anchor = question.spec.sample[0];
    if (!anchor) return;
    const flipped = { x: anchor.x + question.spec.m.d, y: anchor.y - question.spec.m.n };
    const through = lineThrough(anchor, flipped);
    if (!through || linesEquivalent(through, question.spec.line)) return;
    const id = diagnoseLine(
      { kind: "line", line: question.spec.line, form: "any", m: question.spec.m, b: question.spec.b },
      through,
    );
    if (id) seen.add(id);
    const recipRun = question.spec.m.n;
    const recip = { x: anchor.x + (recipRun === 0 ? 1 : recipRun), y: anchor.y + question.spec.m.d };
    const throughRecip = lineThrough(anchor, recip);
    if (throughRecip && !linesEquivalent(throughRecip, question.spec.line)) {
      const recipId = diagnoseLine(
        { kind: "line", line: question.spec.line, form: "any", m: question.spec.m, b: question.spec.b },
        throughRecip,
      );
      if (recipId) seen.add(recipId);
    }
  }
}

function valueCandidates(spec: ValueSpec): (Rational | null)[] {
  const out: (Rational | null)[] = [rat(0), rat(1), rat(-1), null];
  if (spec.value) out.push(rNeg(spec.value), spec.value.n === 0 ? rat(1) : rDiv(rat(1), spec.value));
  if (spec.m) out.push(spec.m, rNeg(spec.m));
  if (spec.b) out.push(spec.b, rNeg(spec.b));
  if (spec.start) out.push(spec.start);
  if (spec.other) out.push(spec.other ?? null);
  if (spec.sourceSlope && !rIsZero(spec.sourceSlope)) {
    out.push(spec.sourceSlope, rNeg(spec.sourceSlope), rDiv(rat(1), spec.sourceSlope), rNeg(rDiv(rat(1), spec.sourceSlope)));
  }
  if (spec.context === "predict" && spec.m && spec.input) out.push(rMul(spec.m, spec.input));
  if (spec.context === "evaluate" && spec.m && spec.b && spec.input) {
    out.push(rAdd(rMul(spec.m, rat(Math.abs(spec.input.n), spec.input.d)), spec.b));
    out.push(rAdd(rMul(spec.m, spec.input), rNeg(spec.b)));
    out.push(rMul(spec.m, rAdd(spec.input, spec.b)));
    out.push(rAdd(rAdd(spec.m, spec.input), spec.b));
  }
  return out;
}
