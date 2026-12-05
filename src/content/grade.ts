import {
  canonicalSlopeIntercept,
  fmtConst,
  lineFromSlope,
  lineFromVertical,
  pointOnLine,
  slopeOf,
  interceptOf,
} from "../math/format.ts";
import {
  equationLayout,
  linesEquivalent,
  parseEquation,
  parseLooseNumber,
  parsePoint,
  type Line,
} from "../math/parse.ts";
import { rat, rAdd, rDiv, rEq, rIsZero, rMul, rNeg, rSub, type Rational } from "../math/rational.ts";
import { MISCONCEPTIONS, type MisconceptionId } from "./misconceptions.ts";
import type {
  GradeResult,
  LineSpec,
  Question,
  StudentResponse,
  ValueSpec,
} from "./types.ts";

function explain(id: MisconceptionId, custom?: Partial<Record<MisconceptionId, string>>): string {
  return custom?.[id] ?? MISCONCEPTIONS[id].plain;
}

function pack(
  correct: boolean,
  misconception: MisconceptionId | null,
  message: string,
  student: string,
  correctText: string,
): GradeResult {
  return {
    correct,
    misconception,
    title: correct ? "Got it" : misconception ? MISCONCEPTIONS[misconception].title : "Not quite",
    message,
    studentAnswerText: student,
    correctAnswerText: correctText,
  };
}

function sameValue(a: Rational | null, b: Rational | null): boolean {
  if (a === null || b === null) return a === b;
  return rEq(a, b);
}

function reciprocal(value: Rational): Rational | null {
  if (rIsZero(value)) return null;
  return rDiv(rat(1), value);
}

function perpendicularSlope(value: Rational): Rational | null {
  const flipped = reciprocal(value);
  return flipped ? rNeg(flipped) : null;
}

export function diagnoseValue(spec: ValueSpec, given: Rational | null): MisconceptionId | null {
  const correct = spec.value;
  if (sameValue(correct, given)) return null;

  if (spec.context === "evaluate" && spec.m && spec.b && spec.input && given) {
    const m = spec.m;
    const b = spec.b;
    const x = spec.input;
    const dropped = rAdd(rMul(m, rat(Math.abs(x.n), x.d)), b);
    const flippedConstant = rAdd(rMul(m, x), rNeg(b));
    const grouped = rMul(m, rAdd(x, b));
    const added = rAdd(rAdd(m, x), b);
    const droppedSlopeSign = rAdd(rMul(rat(Math.abs(m.n), m.d), x), b);
    if (x.n < 0 && rEq(given, dropped) && !rEq(dropped, rAdd(rMul(m, x), b))) return "evaluate-dropped-negative";
    if (rEq(given, grouped) && !rEq(grouped, rAdd(rMul(m, x), b))) return "evaluate-grouped";
    if (rEq(given, added) && !rEq(added, rAdd(rMul(m, x), b))) return "evaluate-arithmetic";
    if (m.n < 0 && rEq(given, droppedSlopeSign)) return "evaluate-sign";
    if (!rIsZero(b) && rEq(given, flippedConstant)) return "evaluate-sign";
  }

  if (spec.context === "rate" && given) {
    if (spec.start && rEq(given, spec.start)) return "rate-used-start-value";
    if (correct && rEq(given, rNeg(correct))) return "rate-sign";
  }

  if (spec.context === "predict" && spec.m && spec.input && given) {
    const rateOnly = rMul(spec.m, spec.input);
    if (rEq(given, rateOnly) && spec.b && !rIsZero(spec.b)) return "forgot-start";
    if (spec.b && rEq(given, spec.b)) return "rate-used-start-value";
    if (correct && rEq(given, rNeg(correct))) return "rate-sign";
    if (spec.m && rEq(given, rMul(rNeg(spec.m), spec.input))) return "rate-sign";
  }

  if (spec.context === "intercept" && given) {
    if (spec.other && rEq(given, spec.other)) return "wrong-axis-intercept";
    if (correct && rEq(given, rNeg(correct))) return "intercept-sign";
  }

  if ((spec.context === "identify-m" || spec.context === "identify-b") && spec.m && spec.b && given) {
    if (spec.context === "identify-m" && rEq(given, spec.b) && !rEq(spec.m, spec.b)) return "m-b-confused";
    if (spec.context === "identify-b" && rEq(given, spec.m) && !rEq(spec.m, spec.b)) return "m-b-confused";
    if (spec.context === "identify-m" && correct && rEq(given, rNeg(correct)) && !rIsZero(correct)) return "slope-sign";
    if (spec.context === "identify-b" && correct && rEq(given, rNeg(correct)) && !rIsZero(correct)) return "intercept-sign";
    if (spec.context === "identify-m" && rEq(given, rNeg(spec.b)) && correct && !rEq(given, correct)) return "intercept-sign";
  }

  if (spec.context === "parallel" && spec.sourceSlope && given) {
    const perp = perpendicularSlope(spec.sourceSlope);
    if (perp && rEq(given, perp)) return "parallel-used-perpendicular";
    if (rEq(given, rNeg(spec.sourceSlope)) && !(perp && rEq(given, perp))) return "slope-sign";
    const rec = reciprocal(spec.sourceSlope);
    if (rec && rEq(given, rec)) return "rise-run-flipped";
  }

  if (spec.context === "perpendicular" && spec.sourceSlope && given) {
    const perp = perpendicularSlope(spec.sourceSlope);
    if (rEq(given, spec.sourceSlope) && !(perp && rEq(spec.sourceSlope, perp))) return "perpendicular-same-slope";
    const negated = rNeg(spec.sourceSlope);
    if (rEq(given, negated) && !(perp && rEq(negated, perp))) return "perpendicular-sign-only";
    const rec = reciprocal(spec.sourceSlope);
    if (rec && rEq(given, rec) && !(perp && rEq(rec, perp))) return "perpendicular-reciprocal-only";
  }

  const slopeContexts = new Set(["slope-graph", "slope-points", "slope-table", "horizontal"]);
  if (slopeContexts.has(spec.context)) {
    if (correct === null && given && rIsZero(given)) return "undefined-vs-zero";
    if (correct === null && given) return "undefined-vs-zero";
    if (correct && rIsZero(correct) && given === null) return "undefined-vs-zero";
    if (correct && given === null) return "undefined-vs-zero";
    if (correct && given && !rIsZero(correct) && rEq(given, rNeg(correct))) {
      return spec.context === "slope-graph" ? "slope-sign" : "subtraction-order";
    }
    if (correct && given && !rIsZero(correct)) {
      const rec = reciprocal(correct);
      if (rec && rEq(given, rec)) return "rise-run-flipped";
    }
    if (spec.context === "horizontal" && correct && given && rEq(given, rNeg(correct)) && !rIsZero(correct)) {
      return "slope-sign";
    }
  }

  return null;
}

export function diagnoseLine(spec: LineSpec, student: Line): MisconceptionId | null {
  if (linesEquivalent(spec.line, student)) return null;
  const m = spec.m ?? slopeOf(spec.line);
  const b = spec.b ?? interceptOf(spec.line);
  const sm = slopeOf(student);
  const sb = interceptOf(student);
  const correctVertical = m === null;
  const studentVertical = sm === null;

  if (correctVertical !== studentVertical) return "horizontal-vertical-swapped";

  if (spec.relation === "parallel" && spec.sourceSlope && sm) {
    const perp = perpendicularSlope(spec.sourceSlope);
    if (perp && rEq(sm, perp)) return "parallel-used-perpendicular";
  }
  if (spec.relation === "perpendicular" && spec.sourceSlope && sm) {
    const perp = perpendicularSlope(spec.sourceSlope);
    if (rEq(sm, spec.sourceSlope) && !(perp && rEq(spec.sourceSlope, perp))) return "perpendicular-same-slope";
    const negated = rNeg(spec.sourceSlope);
    if (rEq(sm, negated) && !(perp && rEq(negated, perp))) return "perpendicular-sign-only";
    const rec = reciprocal(spec.sourceSlope);
    if (rec && rEq(sm, rec) && !(perp && rEq(rec, perp))) return "perpendicular-reciprocal-only";
  }

  if (spec.point && m && sm && sb && rEq(sm, m)) {
    const { x, y } = spec.point;
    if (y !== 0) {
      const flipped = lineFromSlope(m, rSub(rat(-y), rMul(m, rat(x))));
      if (linesEquivalent(student, flipped)) return "point-slope-sign";
    }
    if (x !== 0) {
      const flipped = lineFromSlope(m, rSub(rat(y), rMul(m, rat(-x))));
      if (linesEquivalent(student, flipped)) return "point-slope-sign";
    }
  }

  if (m && b && sm && sb && !rEq(m, b) && rEq(sm, b) && rEq(sb, m)) return "m-b-confused";

  if (m && b && sm && sb && !rIsZero(m)) {
    const rec = reciprocal(m);
    if (rec && rEq(sm, rec) && rEq(sb, b)) return "rise-run-flipped";
  }

  if (m && b && sm && sb && !rIsZero(m) && rEq(sm, rNeg(m)) && rEq(sb, b)) {
    return spec.signMis ?? "slope-sign";
  }

  if (m && b && sm && sb && rEq(sm, m) && !rIsZero(b) && rEq(sb, rNeg(b))) return "intercept-sign";

  if (spec.point && m && sm && sb && spec.point.x !== 0 && rEq(sm, m) && rEq(sb, rat(spec.point.y))) {
    if (!b || !rEq(b, rat(spec.point.y))) return "point-used-as-intercept";
  }

  if (m && sm && rEq(sm, m)) return "wrong-intercept";
  if (m && sm && !rIsZero(m) && rEq(sm, rNeg(m))) return spec.signMis ?? "slope-sign";
  if (m && sm && !rIsZero(m)) {
    const rec = reciprocal(m);
    if (rec && rEq(sm, rec)) return "rise-run-flipped";
  }
  return null;
}

function formOk(spec: LineSpec, layout: ReturnType<typeof equationLayout>): boolean {
  if (spec.form === "any") return true;
  if (spec.form === "slope-intercept") return layout === "slope-intercept";
  if (spec.form === "point-slope") return layout === "point-slope";
  if (spec.form === "standard") {
    if (layout === "standard") return true;
    if (layout === "slope-intercept" && rIsZero(spec.line.a)) return true;
    return false;
  }
  return false;
}

function stripLabel(text: string, allowFunction = false): string {
  const withoutWord = text.trim().replace(/^(slope|answer|m|b)\s*=\s*/i, "");
  if (!allowFunction) return withoutWord;
  return withoutWord.replace(/^f\([^)]*\)\s*=\s*/i, "");
}

function gradeValue(question: Question, spec: ValueSpec, text: string): GradeResult {
  const cleaned = stripLabel(text, spec.context === "evaluate");
  const point = parsePoint(cleaned);
  if (point && spec.axis && spec.value) {
    const onX = rIsZero(point.y) && rEq(point.x, spec.value) && spec.axis === "x";
    const onY = rIsZero(point.x) && rEq(point.y, spec.value) && spec.axis === "y";
    if (onX || onY) return pack(true, null, question.success, text.trim(), question.correctText);
    if (spec.axis === "x" && rIsZero(point.x) && spec.other && rEq(point.y, spec.other)) {
      return pack(false, "wrong-axis-intercept", explain("wrong-axis-intercept", spec.messages), text.trim(), question.correctText);
    }
    if (spec.axis === "y" && rIsZero(point.y) && spec.other && rEq(point.x, spec.other)) {
      return pack(false, "wrong-axis-intercept", explain("wrong-axis-intercept", spec.messages), text.trim(), question.correctText);
    }
  }
  const equation = parseEquation(cleaned);
  if (equation && spec.axis && spec.value) {
    if (spec.axis === "x" && rIsZero(equation.b) && !rIsZero(equation.a)) {
      const x = rat(equation.c.n * equation.a.d, equation.c.d * equation.a.n);
      if (rEq(x, spec.value)) return pack(true, null, question.success, text.trim(), question.correctText);
    }
    if (spec.axis === "y" && rIsZero(equation.a) && !rIsZero(equation.b)) {
      const y = rat(equation.c.n * equation.b.d, equation.c.d * equation.b.n);
      if (rEq(y, spec.value)) return pack(true, null, question.success, text.trim(), question.correctText);
    }
  }
  const parsed = parseLooseNumber(cleaned);
  if (parsed === null) {
    return pack(
      false,
      "unclassified",
      "I couldn't read that as a number. Try something like 2, -1/2, or 0.5.",
      text.trim() || "(blank)",
      question.correctText,
    );
  }
  const given = parsed === "undefined" ? null : parsed;
  if (sameValue(spec.value, given)) return pack(true, null, question.success, text.trim(), question.correctText);
  const id = diagnoseValue(spec, given);
  const misconception = id ?? "unclassified";
  return pack(false, misconception, explain(misconception, spec.messages), text.trim(), question.correctText);
}

function gradeLine(question: Question, spec: LineSpec, text: string): GradeResult {
  const cleaned = stripLabel(text);
  const student = parseEquation(cleaned);
  if (!student) {
    return pack(
      false,
      "unclassified",
      "I couldn't read that equation. Try a form like y = 2x + 3, y − 1 = 2(x − 4), or 2x + y = 6.",
      text.trim() || "(blank)",
      question.correctText,
    );
  }
  if (linesEquivalent(student, spec.line)) {
    const layout = equationLayout(cleaned);
    if (formOk(spec, layout)) return pack(true, null, question.success, text.trim(), question.correctText);
    return pack(false, "wrong-form", explain("wrong-form", spec.messages), text.trim(), question.correctText);
  }
  const id = diagnoseLine(spec, student) ?? "unclassified";
  return pack(false, id, explain(id, spec.messages), text.trim(), question.correctText);
}

function distinctPoints(points: { x: number; y: number }[]): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (const point of points) {
    if (!out.some((item) => item.x === point.x && item.y === point.y)) out.push(point);
  }
  return out;
}

export function lineThrough(p: { x: number; y: number }, q: { x: number; y: number }): Line | null {
  if (p.x === q.x && p.y === q.y) return null;
  if (p.x === q.x) return lineFromVertical(p.x);
  const m = rat(q.y - p.y, q.x - p.x);
  const b = rSub(rat(p.y), rMul(m, rat(p.x)));
  return lineFromSlope(m, b);
}

function pointsText(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "(no points)";
  return points.map((point) => `(${point.x}, ${point.y})`).join(" and ");
}

function gradePlot(question: Question, spec: Extract<Question["spec"], { kind: "plot" }>, points: { x: number; y: number }[]): GradeResult {
  const unique = distinctPoints(points);
  const shown = pointsText(unique);
  if (unique.length < 2) {
    return pack(false, "needs-two-points", explain("needs-two-points", spec.messages), shown, question.correctText);
  }
  const hits = unique.filter((point) => pointOnLine(point.x, point.y, spec.line));
  if (hits.length === unique.length) {
    return pack(true, null, question.success, shown, question.correctText);
  }
  if (unique.length === 2) {
    const through = lineThrough(unique[0], unique[1]);
    if (through) {
      const asLine: LineSpec = {
        kind: "line",
        line: spec.line,
        form: "any",
        m: spec.m,
        b: spec.b ?? undefined,
        messages: spec.messages,
      };
      const id = diagnoseLine(asLine, through);
      if (id) return pack(false, id, explain(id, spec.messages), shown, question.correctText);
    }
  }
  if (hits.length === 1) {
    return pack(false, "point-not-on-line", explain("point-not-on-line", spec.messages), shown, question.correctText);
  }
  return pack(false, "unclassified", explain("unclassified", spec.messages), shown, question.correctText);
}

export function grade(question: Question, response: StudentResponse): GradeResult {
  if (response.type === "unsure") {
    return pack(false, "unsure", explain("unsure"), "Not sure", question.correctText);
  }
  if (question.spec.kind === "mc") {
    if (response.type !== "choice") {
      return pack(false, "unclassified", "Choose one of the answers.", "(blank)", question.correctText);
    }
    if (response.id === question.spec.correctId) {
      const label = question.input.type === "mc" ? question.input.choices.find((choice) => choice.id === response.id)?.label ?? response.id : response.id;
      return pack(true, null, question.success, label, question.correctText);
    }
    const wrong = question.spec.wrong[response.id];
    const label = question.input.type === "mc" ? question.input.choices.find((choice) => choice.id === response.id)?.label ?? response.id : response.id;
    if (!wrong) return pack(false, "unclassified", explain("unclassified"), label, question.correctText);
    return pack(false, wrong.misconception, wrong.message, label, question.correctText);
  }
  if (question.spec.kind === "plot") {
    if (response.type !== "points") {
      return pack(false, "needs-two-points", explain("needs-two-points", question.spec.messages), "(no points)", question.correctText);
    }
    return gradePlot(question, question.spec, response.points);
  }
  if (response.type !== "text") {
    return pack(false, "unclassified", "Type an answer to continue.", "(blank)", question.correctText);
  }
  if (!response.text.trim()) {
    return pack(false, "unclassified", "Enter an answer, or tap Not sure.", "(blank)", question.correctText);
  }
  if (question.spec.kind === "value") return gradeValue(question, question.spec, response.text);
  return gradeLine(question, question.spec, response.text);
}

export function displayLine(line: Line): string {
  return canonicalSlopeIntercept(line) ?? fmtConst(line.c);
}
