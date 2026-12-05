import {
  canonicalSlopeIntercept,
  fmtBareSlope,
  fmtConst,
  fmtNiceDecimal,
  fmtPointSlope,
  fmtSlopeIntercept,
  fmtSlopeToken,
  fmtStandard,
  lineFromSlope,
  lineFromVertical,
  pointOnLine,
} from "../math/format.ts";
import { linesEquivalent, type Line } from "../math/parse.ts";
import { rat, rAdd, rDiv, rEq, rIsZero, rMul, rNeg, rSub, type Rational } from "../math/rational.ts";
import { diagnoseLine, diagnoseValue } from "./grade.ts";
import { MISCONCEPTIONS, type MisconceptionId } from "./misconceptions.ts";
import { chance, makeRng, pick, ri, shuffle, type Rng } from "./rng.ts";
import { SKILLS, type SkillId } from "./skills.ts";
import { math, plain } from "./text.ts";
import type {
  GenMode,
  GraphLine,
  InputSpec,
  LineForm,
  LineSpec,
  McSpec,
  Question,
  Stimulus,
  StudentResponse,
  ValueSpec,
} from "./types.ts";

const SLOPES: Rational[] = [
  rat(1), rat(2), rat(3), rat(4), rat(-1), rat(-2), rat(-3), rat(-4),
  rat(1, 2), rat(3, 2), rat(5, 2), rat(-1, 2), rat(-3, 2),
  rat(1, 3), rat(2, 3), rat(-1, 3), rat(-2, 3), rat(3, 4), rat(-3, 4),
];

const GRAPH_SLOPES: Rational[] = [
  rat(1), rat(2), rat(3), rat(-1), rat(-2), rat(-3),
  rat(1, 2), rat(3, 2), rat(-1, 2), rat(-3, 2),
  rat(1, 3), rat(2, 3), rat(-2, 3), rat(3, 4),
];

interface Pt {
  x: number;
  y: number;
}

let sequence = 1;

function qid(skillId: string): string {
  sequence += 1;
  return `${skillId}-${sequence}`;
}

function msg(id: MisconceptionId, messages?: Partial<Record<MisconceptionId, string>>): string {
  return messages?.[id] ?? MISCONCEPTIONS[id].plain;
}

function keyOf(label: string): string {
  return plain(label).replace(/\s+/g, "").toLowerCase();
}

function show(n: number): string {
  return n < 0 ? `(${n})` : String(n);
}

function lattice(line: Line, min = -4, max = 4): Pt[] {
  const points: Pt[] = [];
  for (let x = min; x <= max; x += 1) {
    for (let y = min; y <= max; y += 1) {
      if (pointOnLine(x, y, line)) points.push({ x, y });
    }
  }
  return points;
}

function visibleLine(rng: Rng): { m: Rational; b: Rational; line: Line; points: Pt[] } {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const m = pick(rng, GRAPH_SLOPES);
    const b = rat(ri(rng, -3, 3));
    const line = lineFromSlope(m, b);
    const points = lattice(line);
    if (points.length >= 2) return { m, b, line, points };
  }
  const line = lineFromSlope(rat(2), rat(1));
  return { m: rat(2), b: rat(1), line, points: lattice(line) };
}

function triangleFor(m: Rational, points: Pt[]): { x: number; y: number; run: number; rise: number } | undefined {
  for (const point of points) {
    const x = point.x + m.d;
    const y = point.y + m.n;
    if (x >= -5 && x <= 5 && y >= -5 && y <= 5) return { x: point.x, y: point.y, run: m.d, rise: m.n };
  }
  return undefined;
}

function graph(lines: GraphLine[], extras?: Partial<Extract<Stimulus, { type: "graph" }>>): Stimulus {
  return { type: "graph", xMin: -5, xMax: 5, yMin: -5, yMax: 5, lines, ...extras };
}

function none(): Stimulus {
  return { type: "none" };
}

function pointPair(rng: Rng, m: Rational): Pt & { x2: number; y2: number } {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const x1 = ri(rng, -5, 3);
    const y1 = ri(rng, -5, 5);
    const dir = chance(rng, 0.5) ? 1 : -1;
    const x2 = x1 + dir * m.d;
    const y2 = y1 + dir * m.n;
    if (x2 >= -6 && x2 <= 6 && y2 >= -8 && y2 <= 8 && x2 !== x1) return { x: x1, y: y1, x2, y2 };
  }
  return { x: 0, y: 0, x2: m.d, y2: m.n };
}

function tableRows(m: Rational, b: number, start: number): { x: number; y: number }[] {
  return [0, 1, 2, 3].map((step) => {
    const x = start + step * m.d;
    const y = (m.n * x) / m.d + b;
    return { x, y };
  });
}

function numberAccepts(value: Rational | null): string[] {
  if (!value) return ["undefined", "no slope", "undefined slope"];
  const out = new Set<string>([fmtConst(value)]);
  const decimal = fmtNiceDecimal(value);
  if (decimal) out.add(decimal);
  if (value.n < 0) out.add(`${Math.abs(value.n)}/-${value.d}`);
  if (value.d !== 1) out.add(`${value.n}/${value.d}`);
  return [...out];
}

function commute(m: Rational, b: Rational): string | null {
  if (rIsZero(m) || rIsZero(b)) return null;
  const slope = fmtSlopeToken(m);
  if (b.n > 0) return `y = ${fmtConst(b)} + ${slope}`;
  return `y = -${fmtConst(rat(Math.abs(b.n), b.d))} + ${slope}`;
}

function decimalSlopeIntercept(m: Rational, b: Rational): string | null {
  if (m.d === 1 && b.d === 1) return null;
  const slopeText = m.d === 1 ? (m.n === 1 ? "x" : m.n === -1 ? "-x" : `${m.n}x`) : decimalToken(m);
  const intercept = b.d === 1 ? String(b.n) : fmtNiceDecimal(b);
  if (!slopeText || !intercept) return null;
  if (intercept === "0") return `y = ${slopeText}`;
  if (intercept.startsWith("-")) return `y = ${slopeText} - ${intercept.slice(1)}`;
  return `y = ${slopeText} + ${intercept}`;
}

function decimalToken(m: Rational): string | null {
  const decimal = fmtNiceDecimal(m);
  if (!decimal) return null;
  if (decimal === "1") return "x";
  if (decimal === "-1") return "-x";
  return `${decimal}x`;
}

function lineAccepts(form: LineForm, line: Line, m?: Rational | null, b?: Rational, pointSlope?: string): string[] {
  const out = new Set<string>();
  const add = (value?: string | null) => {
    if (value) out.add(value);
  };
  const slopeIntercept = m && b !== undefined ? fmtSlopeIntercept(m, b) : canonicalSlopeIntercept(line);
  if ((form === "any" || form === "slope-intercept") && slopeIntercept) {
    add(slopeIntercept);
    add(slopeIntercept.replace(/\s+/g, ""));
    if (m && b) {
      add(commute(m, b));
      const commuted = commute(m, b);
      if (commuted) add(commuted.replace(/\s+/g, ""));
      add(decimalSlopeIntercept(m, b));
    }
  }
  if (form === "any" || form === "standard") {
    const standard = fmtStandard(line);
    add(standard);
    add(standard.replace(/\s+/g, ""));
  }
  if ((form === "any" || form === "point-slope") && pointSlope) {
    add(pointSlope);
    add(pointSlope.replace(/\s+/g, ""));
  }
  return [...out];
}

function buildMc(
  rng: Rng,
  correctLabel: string,
  wrongs: { label: string; misconception: MisconceptionId; message: string }[],
): { input: InputSpec; spec: McSpec; model: StudentResponse } | null {
  const seen = new Set<string>([keyOf(correctLabel)]);
  const unique = wrongs.filter((wrong) => {
    const key = keyOf(wrong.label);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (unique.length < 2) return null;
  const items = shuffle(rng, [{ label: correctLabel, correct: true as const }, ...unique.slice(0, 3).map((wrong) => ({ ...wrong, correct: false as const }))]);
  const choices = items.map((item, index) => ({ id: `c${index}`, label: item.label }));
  const correctId = `c${items.findIndex((item) => item.correct)}`;
  const wrong: McSpec["wrong"] = {};
  items.forEach((item, index) => {
    if (!item.correct) wrong[`c${index}`] = { misconception: item.misconception, message: item.message };
  });
  return { input: { type: "mc", choices }, spec: { kind: "mc", correctId, wrong }, model: { type: "choice", id: correctId } };
}

function preferMc(mode: GenMode, rng: Rng): boolean {
  if (mode === "mastery" || mode === "test") return chance(rng, 0.22);
  if (mode === "diagnostic") return chance(rng, 0.4);
  return chance(rng, 0.5);
}

function slopeMessages(m: Rational | null, context: "slope-graph" | "slope-points" | "slope-table" | "horizontal"): Partial<Record<MisconceptionId, string>> {
  const nice = m ? fmtConst(m) : "undefined";
  const negative = m ? fmtConst(rNeg(m)) : "0";
  const flipped = m && !rIsZero(m) ? fmtConst(rDiv(rat(1), m)) : null;
  const sign = context === "slope-graph" ? "slope-sign" : "subtraction-order";
  const messages: Partial<Record<MisconceptionId, string>> = {
    "undefined-vs-zero":
      m === null
        ? "This line is vertical, so the slope is undefined. Zero would mean a flat horizontal line."
        : rIsZero(m)
          ? "This line is horizontal, so the slope is 0. Undefined is reserved for vertical lines."
          : `This line has a real slope, ${nice}. Undefined would mean a vertical line.`,
  };
  if (m && !rIsZero(m)) {
    messages[sign] =
      context === "slope-graph"
        ? `${m.n > 0 ? "The line climbs from left to right, so the slope is positive." : "The line drops from left to right, so the slope is negative."} It's ${nice}, not ${negative}.`
        : context === "slope-table"
          ? `Take both changes in the same direction down the table. Mixing the order flips the sign to ${negative}. The slope is ${nice}.`
          : `Subtract the y-values and the x-values in the same order. Opposite orders flip the sign to ${negative}. The slope is ${nice}.`;
    if (flipped) {
      messages["rise-run-flipped"] =
        context === "slope-table"
          ? `That uses the x change over the y change. Slope is the y column over the x column: ${nice}, not ${flipped}.`
          : `That's run over rise. Slope is the vertical change over the horizontal change: ${nice}, not ${flipped}.`;
    }
  }
  return messages;
}

function lineMessages(m: Rational, b: Rational, point?: Pt): Partial<Record<MisconceptionId, string>> {
  const equation = fmtSlopeIntercept(m, b);
  const messages: Partial<Record<MisconceptionId, string>> = {
    "slope-sign": `${m.n > 0 ? "The line climbs, so m stays positive." : "The line drops, so m stays negative."} The equation is ${equation}.`,
    "subtraction-order": `The slope's sign flipped because the subtractions ran in opposite directions. The equation is ${equation}.`,
    "rise-run-flipped": `The slope fraction is upside down. Rise over run gives ${equation}.`,
    "m-b-confused": `Slope and intercept traded places. m is ${fmtConst(m)} and b is ${fmtConst(b)}, so the equation is ${equation}.`,
    "intercept-sign": `The intercept's sign flipped. b is ${fmtConst(b)}, which makes ${equation}.`,
    "wrong-intercept": `The slant is right, but the line is shifted. The y-intercept is ${fmtConst(b)}, so you want ${equation}.`,
    "wrong-form": "That's the same line. This question wants a specific form, so rewrite it to match.",
    "point-slope-sign": point
      ? `Point-slope form subtracts each coordinate. For (${point.x}, ${point.y}), a negative coordinate turns one of those minuses into a plus.`
      : MISCONCEPTIONS["point-slope-sign"].plain,
    "point-used-as-intercept": point
      ? `(${point.x}, ${point.y}) is on the line, but ${point.y} is the intercept only if x is 0. Solving gives ${equation}.`
      : MISCONCEPTIONS["point-used-as-intercept"].plain,
    "horizontal-vertical-swapped": "Horizontal lines keep y constant (y = a number). Vertical lines keep x constant (x = a number).",
    "parallel-used-perpendicular": "Parallel lines copy the slope. The negative reciprocal would turn the line perpendicular.",
    "perpendicular-same-slope": "That slope stays parallel. Perpendicular slopes are negative reciprocals.",
    "perpendicular-sign-only": "The sign changed, but the fraction still needs to flip. Then the sign change sticks.",
    "perpendicular-reciprocal-only": "The fraction flipped. Perpendicular also changes the sign.",
    "rate-sign": `Check whether the story increases or decreases. The equation is ${equation}.`,
  };
  return messages;
}

function finish(question: Omit<Question, "id"> & { id?: string }): Question {
  return { ...question, id: question.id ?? qid(question.skillId) };
}

function valueQuestion(args: {
  skillId: SkillId;
  rng: Rng;
  mode: GenMode;
  prompt: string;
  hint: string;
  steps: string[];
  success: string;
  stimulus: Stimulus;
  spec: ValueSpec;
  correctText: string;
  plainCorrect: string;
  keypad?: "number" | "slope";
  allowMc?: boolean;
}): Question {
  const accepts = numberAccepts(args.spec.value);
  if (args.allowMc !== false && preferMc(args.mode, args.rng)) {
    const mc = mcForValue(args.rng, args.spec);
    if (mc) {
      return finish({
        skillId: args.skillId,
        prompt: args.prompt,
        hint: args.hint,
        steps: args.steps,
        success: args.success,
        correctText: args.correctText,
        stimulus: args.stimulus,
        ...mc,
      });
    }
  }
  return finish({
    skillId: args.skillId,
    prompt: args.prompt,
    hint: args.hint,
    steps: args.steps,
    success: args.success,
    correctText: args.correctText,
    stimulus: args.stimulus,
    input: { type: "text", keypad: args.keypad ?? "number" },
    spec: args.spec,
    model: { type: "text", text: args.plainCorrect },
    alsoAccept: accepts,
  });
}

function mcForValue(rng: Rng, spec: ValueSpec): { input: InputSpec; spec: McSpec; model: StudentResponse } | null {
  const pool: (Rational | null)[] = [];
  const push = (value: Rational | null | undefined) => {
    if (value !== undefined) pool.push(value);
  };
  push(spec.value === null ? rat(0) : rNeg(spec.value));
  if (spec.value && !rIsZero(spec.value)) push(rDiv(rat(1), spec.value));
  push(rat(0));
  push(null);
  push(rat(1));
  push(rat(-1));
  push(spec.b);
  push(spec.m);
  push(spec.start);
  push(spec.other);
  if (spec.sourceSlope) {
    push(spec.sourceSlope);
    push(rNeg(spec.sourceSlope));
    if (!rIsZero(spec.sourceSlope)) {
      push(rDiv(rat(1), spec.sourceSlope));
      push(rNeg(rDiv(rat(1), spec.sourceSlope)));
    }
  }
  if (spec.context === "evaluate" && spec.m && spec.b && spec.input) {
    const { m, b, input } = spec;
    push(rAdd(rMul(m, rat(Math.abs(input.n), input.d)), b));
    push(rAdd(rMul(m, input), rNeg(b)));
    push(rMul(m, rAdd(input, b)));
    push(rAdd(rAdd(m, input), b));
  }
  if (spec.context === "predict" && spec.m && spec.input && spec.b) {
    push(rMul(spec.m, spec.input));
    push(spec.b);
  }
  const correctLabel = spec.value === null ? "undefined" : math(fmtConst(spec.value));
  const wrongs: { label: string; misconception: MisconceptionId; message: string }[] = [];
  for (const candidate of pool) {
    if ((spec.value === null && candidate === null) || (spec.value && candidate && rEq(spec.value, candidate))) continue;
    const id = diagnoseValue(spec, candidate);
    if (!id) continue;
    const label = candidate === null ? "undefined" : math(fmtConst(candidate));
    wrongs.push({ label, misconception: id, message: msg(id, spec.messages) });
    if (wrongs.length >= 4) break;
  }
  return buildMc(rng, correctLabel, wrongs);
}

function lineQuestion(args: {
  skillId: SkillId;
  rng: Rng;
  mode: GenMode;
  prompt: string;
  hint: string;
  steps: string[];
  success: string;
  stimulus: Stimulus;
  spec: LineSpec;
  allowMc?: boolean;
  pointSlopeText?: string;
}): Question {
  const m = args.spec.m ?? undefined;
  const b = args.spec.b;
  const canonical =
    args.spec.form === "standard"
      ? fmtStandard(args.spec.line)
      : args.spec.form === "point-slope" && args.pointSlopeText
        ? args.pointSlopeText
        : m && b !== undefined
          ? fmtSlopeIntercept(m, b)
          : (canonicalSlopeIntercept(args.spec.line) ?? fmtStandard(args.spec.line));
  const accepts = lineAccepts(args.spec.form, args.spec.line, m ?? null, b, args.pointSlopeText);
  if (args.allowMc && preferMc(args.mode, args.rng)) {
    const mc = mcForLine(args.rng, args.spec, canonical);
    if (mc) {
      return finish({
        skillId: args.skillId,
        prompt: args.prompt,
        hint: args.hint,
        steps: args.steps,
        success: args.success,
        correctText: math(canonical),
        stimulus: args.stimulus,
        ...mc,
      });
    }
  }
  return finish({
    skillId: args.skillId,
    prompt: args.prompt,
    hint: args.hint,
    steps: args.steps,
    success: args.success,
    correctText: math(canonical),
    stimulus: args.stimulus,
    input: { type: "text", keypad: "equation" },
    spec: args.spec,
    model: { type: "text", text: canonical },
    alsoAccept: accepts,
  });
}

function mcForLine(rng: Rng, spec: LineSpec, canonical: string): { input: InputSpec; spec: McSpec; model: StudentResponse } | null {
  if (!spec.m || spec.b === undefined) return null;
  const m = spec.m;
  const b = spec.b;
  const pool: Line[] = [lineFromSlope(rNeg(m), b), lineFromSlope(m, rNeg(b))];
  if (!rIsZero(m)) pool.push(lineFromSlope(rDiv(rat(1), m), b));
  if (!rEq(m, b)) pool.push(lineFromSlope(b, m));
  if (spec.point && spec.point.x !== 0) pool.push(lineFromSlope(m, rat(spec.point.y)));
  if (spec.point) {
    pool.push(lineFromSlope(m, rSub(rat(-spec.point.y), rMul(m, rat(spec.point.x)))));
    pool.push(lineFromSlope(m, rSub(rat(spec.point.y), rMul(m, rat(-spec.point.x)))));
  }
  if (spec.sourceSlope && !rIsZero(spec.sourceSlope)) {
    pool.push(lineFromSlope(rNeg(rDiv(rat(1), spec.sourceSlope)), b));
    pool.push(lineFromSlope(spec.sourceSlope, b));
    pool.push(lineFromSlope(rNeg(spec.sourceSlope), b));
  }
  const wrongs: { label: string; misconception: MisconceptionId; message: string }[] = [];
  for (const candidate of pool) {
    if (linesEquivalent(candidate, spec.line)) continue;
    const id = diagnoseLine(spec, candidate);
    if (!id) continue;
    const labelText = canonicalSlopeIntercept(candidate) ?? fmtStandard(candidate);
    wrongs.push({ label: math(labelText), misconception: id, message: msg(id, spec.messages) });
  }
  return buildMc(rng, math(canonical), wrongs);
}

interface Story {
  tell: (rate: number, start: number) => string;
  slopeMeans: (rate: number) => string;
  interceptMeans: (start: number) => string;
  increasing: boolean;
}

const STORIES: Story[] = [
  {
    increasing: true,
    tell: (rate, start) => `Brayden already has $${start} saved and adds $${rate} every week. x is the number of weeks from today. y is the dollars saved.`,
    slopeMeans: (rate) => `He saves $${rate} each week`,
    interceptMeans: (start) => `He already has $${start} when x = 0`,
  },
  {
    increasing: true,
    tell: (rate, start) => `A repair visit costs $${start} to show up, plus $${rate} for each hour of work. x is hours. y is the total cost in dollars.`,
    slopeMeans: (rate) => `The cost increases by $${rate} each hour`,
    interceptMeans: (start) => `The $${start} visit fee, charged even for 0 hours`,
  },
  {
    increasing: true,
    tell: (rate, start) => `A rideshare charges $${start} to start the trip plus $${rate} per mile. x is miles. y is the fare in dollars.`,
    slopeMeans: (rate) => `The fare goes up $${rate} for each extra mile`,
    interceptMeans: (start) => `The $${start} starting charge, before any miles`,
  },
  {
    increasing: true,
    tell: (rate, start) => `A phone plan is $${start} a month plus $${rate} for each extra gigabyte. x is extra gigabytes. y is the monthly bill in dollars.`,
    slopeMeans: (rate) => `Each extra gigabyte adds $${rate}`,
    interceptMeans: (start) => `The $${start} base price when no extra data is used`,
  },
  {
    increasing: false,
    tell: (rate, start) => `A candle is ${start} cm tall and burns ${rate} cm every hour. x is hours. y is the height in centimeters.`,
    slopeMeans: (rate) => `The height drops by ${rate} cm each hour`,
    interceptMeans: (start) => `The candle starts at ${start} cm, before it is lit`,
  },
  {
    increasing: false,
    tell: (rate, start) => `A pool holds ${start} gallons and drains ${rate} gallons per minute. x is minutes. y is gallons left.`,
    slopeMeans: (rate) => `The pool loses ${rate} gallons each minute`,
    interceptMeans: (start) => `The pool starts with ${start} gallons`,
  },
  {
    increasing: false,
    tell: (rate, start) => `On a hike the temperature is ${start}° and drops ${rate}° each hour. x is hours. y is the temperature.`,
    slopeMeans: (rate) => `The temperature falls ${rate} degrees each hour`,
    interceptMeans: (start) => `The temperature is ${start}° at the start, when x = 0`,
  },
];

function makeStory(rng: Rng): { story: Story; rate: number; start: number; m: Rational; b: Rational; line: Line } {
  const story = pick(rng, STORIES);
  const rate = ri(rng, 2, 8);
  const start = ri(rng, 4, 12) * (story.increasing ? 5 : 4);
  const m = rat(story.increasing ? rate : -rate);
  const b = rat(start);
  return { story, rate, start, m, b, line: lineFromSlope(m, b) };
}

function whatIsFunction(rng: Rng): Question {
  const slope = ri(rng, 2, 5);
  const intercept = ri(rng, -4, 6);
  const repeated = ri(rng, 1, 4);
  const correct = "A function can send different inputs to the same output. It cannot send one input to two outputs.";
  const mc = buildMc(rng, correct, [
    {
      label: `The vertical line x = ${ri(rng, -3, 4) || 2} is a function.`,
      misconception: "failed-vertical-line-test",
      message: "A vertical line pairs one x with every y. That input has many outputs, so it is not a function. Horizontal lines are functions. Vertical lines are not.",
    },
    {
      label: `The points (${repeated}, 3) and (${repeated}, 8) can both belong to a function.`,
      misconception: "failed-vertical-line-test",
      message: `x = ${repeated} would have two outputs, 3 and 8. A function needs exactly one output for that input.`,
    },
    {
      label: "If two points share the same y-value, the relation is not a function.",
      misconception: "input-output-swapped",
      message: "Shared outputs are allowed. Two different inputs can land on the same y. The rule only limits outputs per input.",
    },
    {
      label: "Every straight line is a function.",
      misconception: "line-means-function",
      message: `Most lines are functions, including y = ${slope}x + ${intercept}. A vertical line is straight and still not a function.`,
    },
  ]);
  if (!mc) throw new Error("function choices collapsed");
  return finish({
    skillId: "what-is-function",
    prompt: "Which statement about functions is true?",
    hint: "Look at the inputs (the x-values). Each input needs one output. Outputs are allowed to repeat.",
    steps: [
      "A function assigns exactly one output to each input.",
      "Repeating an output is fine. Repeating an input with a new output is not.",
      "The vertical line test checks the same idea on a graph: a vertical line should hit the graph once.",
    ],
    success: "Yes. One input, one output. Repeating y's is fine. A vertical line is not.",
    correctText: correct,
    stimulus: none(),
    ...mc,
  });
}

function functionNotation(rng: Rng): Question {
  const m = ri(rng, 2, 6) * (chance(rng, 0.5) ? -1 : 1);
  const b = ri(rng, -5, 8);
  const input = ri(rng, 2, 6);
  const expr = fmtSlopeIntercept(rat(m), rat(b)).replace(/^y = /, "");
  const correct = `The output of the rule when the input is ${input}`;
  const mc = buildMc(rng, correct, [
    {
      label: `f times ${input}`,
      misconception: "function-notation-multiply",
      message: `f(${input}) does not mean multiplication. f is the name of the function. The parentheses say "use ${input} as the input."`,
    },
    {
      label: `The input that makes the output equal ${input}`,
      misconception: "input-output-swapped",
      message: `f(${input}) means the input is already ${input}. You're finding the output, not solving for an input.`,
    },
    {
      label: `The slope is ${input}`,
      misconception: "notation-is-slope",
      message: `${input} is the input in f(${input}), not the slope. In ${expr}, the slope is the number with x.`,
    },
  ]);
  if (!mc) throw new Error("notation choices collapsed");
  return finish({
    skillId: "function-notation",
    prompt: `Look at ${math(`f(x) = ${expr}`)}. What does ${math(`f(${input})`)} mean?`,
    hint: "Say the parentheses as 'of'. f(3) is 'f of 3': the output when the input is 3.",
    steps: [
      "f is the name of the rule, not a number.",
      `f(${input}) means replace x with ${input}.`,
      "It does not mean f multiplied by that number, and it is not the slope.",
    ],
    success: `Right. f(${input}) is the output of this rule when x is ${input}.`,
    correctText: correct,
    stimulus: none(),
    ...mc,
  });
}

function evaluateFunction(rng: Rng, mode: GenMode): Question {
  const m = rat(pick(rng, [1, 2, 3, 4, 5, -1, -2, -3, -4]));
  const b = rat(pick(rng, [-6, -4, -3, -1, 1, 2, 3, 5, 7]));
  const input = rat(pick(rng, [-5, -3, -2, -1, 0, 2, 3, 4, 6]));
  const value = rAdd(rMul(m, input), b);
  const expr = fmtSlopeIntercept(m, b).replace(/^y = /, "");
  const signedInput = fmtConst(input);
  const messages: ValueSpec["messages"] = {
    "evaluate-dropped-negative": `Keep the negative when you substitute. f(${signedInput}) uses ${signedInput}, not the positive version. The output is ${fmtConst(value)}.`,
    "evaluate-sign": `A sign from ${expr} flipped. Multiply ${fmtConst(m)} by ${signedInput} first, then keep the constant ${fmtConst(b)}. You should get ${fmtConst(value)}.`,
    "evaluate-arithmetic": `${fmtConst(m)}x means multiply, not add. ${fmtConst(m)} times ${signedInput}, then the constant, gives ${fmtConst(value)}.`,
    "evaluate-grouped": `The constant stays outside the multiplication. Do ${fmtConst(m)} · ${signedInput} first, then add ${fmtConst(b)}. The result is ${fmtConst(value)}.`,
  };
  return valueQuestion({
    skillId: "evaluate-function",
    rng,
    mode,
    prompt: `If ${math(`f(x) = ${expr}`)}, what is ${math(`f(${signedInput})`)}?`,
    hint: "Replace every x with the input, parentheses included when the input is negative. Multiply, then add the constant.",
    steps: [
      `Write ${math(`f(${signedInput}) = ${expr.replaceAll("x", `(${signedInput})`)}`)}.`,
      `Multiply: ${fmtConst(m)} · ${signedInput} = ${fmtConst(rMul(m, input))}.`,
      `Then add ${fmtConst(b)}: ${fmtConst(value)}.`,
    ],
    success: `Yes. ${math(`f(${signedInput}) = ${fmtConst(value)}`)}.`,
    stimulus: none(),
    spec: { kind: "value", value, context: "evaluate", m, b, input, messages },
    correctText: math(fmtConst(value)),
    plainCorrect: fmtConst(value),
    keypad: "number",
  });
}

function slopeGraph(rng: Rng, mode: GenMode): Question {
  const visible = visibleLine(rng);
  const { m, b, points } = visible;
  const triangle = triangleFor(m, points);
  const messages = slopeMessages(m, "slope-graph");
  const second = points.find((point) => point.x !== points[0]?.x) ?? points[1] ?? points[0];
  const anchor = points[0] ?? { x: 0, y: b.n };
  return valueQuestion({
    skillId: "slope-graph",
    rng,
    mode,
    prompt: "What is the slope of the line in the graph?",
    hint: "Pick two points on the grid line. Rise is the vertical change, run is the horizontal change. Up is positive, down is negative.",
    steps: [
      `Two points on the line are (${anchor.x}, ${anchor.y}) and (${second?.x ?? anchor.x + m.d}, ${second?.y ?? anchor.y + m.n}).`,
      `Rise = ${m.n > 0 ? "up" : "down"} ${Math.abs(m.n)}. Run = ${m.d}.`,
      `Slope = ${fmtConst(m)}. The equation is ${fmtSlopeIntercept(m, b)}.`,
    ],
    success: `The slope is ${fmtConst(m)}. ${m.n > 0 ? "It climbs from left to right." : "It drops from left to right."}`,
    stimulus: graph([{ kind: "slope", m, b }], {
      triangle,
      hideTriangleUntilHint: true,
      points: [anchor, second ?? anchor].filter((point, index, list) => list.findIndex((item) => item.x === point.x && item.y === point.y) === index),
    }),
    spec: { kind: "value", value: m, context: "slope-graph", m, b, messages },
    correctText: math(fmtConst(m)),
    plainCorrect: fmtConst(m),
    keypad: "slope",
  });
}

function slopePoints(rng: Rng, mode: GenMode): Question {
  const m = pick(rng, SLOPES.filter((slope) => !rIsZero(slope)));
  const pair = pointPair(rng, m);
  const messages = slopeMessages(m, "slope-points");
  const rise = pair.y2 - pair.y;
  const run = pair.x2 - pair.x;
  return valueQuestion({
    skillId: "slope-points",
    rng,
    mode,
    prompt: `What is the slope of the line through ${math(`(${pair.x}, ${pair.y})`)} and ${math(`(${pair.x2}, ${pair.y2})`)}?`,
    hint: "Slope = (y₂ − y₁) / (x₂ − x₁). Use the same point as 'point 2' in both subtractions.",
    steps: [
      `Rise: ${show(pair.y2)} − ${show(pair.y)} = ${rise}.`,
      `Run: ${show(pair.x2)} − ${show(pair.x)} = ${run}.`,
      `Slope = ${rise}/${run} = ${fmtConst(m)}.`,
    ],
    success: `Yes. Same subtraction order on both coordinates gives ${fmtConst(m)}.`,
    stimulus: none(),
    spec: { kind: "value", value: m, context: "slope-points", m, messages },
    correctText: math(fmtConst(m)),
    plainCorrect: fmtConst(m),
    keypad: "slope",
  });
}

function slopeTable(rng: Rng, mode: GenMode): Question {
  const m = pick(rng, GRAPH_SLOPES.filter((slope) => !rIsZero(slope)));
  const b = ri(rng, -3, 4);
  const start = pick(rng, [-2 * m.d, -m.d, 0, m.d]);
  const rows = tableRows(m, b, start);
  const messages = slopeMessages(m, "slope-table");
  const [first, second] = rows;
  if (!first || !second) throw new Error("table");
  return valueQuestion({
    skillId: "slope-table",
    rng,
    mode,
    prompt: "The table shows a linear function. What is the slope?",
    hint: "Pick any two rows. Slope is the change in the y column divided by the change in the x column.",
    steps: [
      `From x = ${first.x} to x = ${second.x}, the x change is ${second.x - first.x}.`,
      `The y change over those same rows is ${second.y - first.y}.`,
      `Slope = ${second.y - first.y}/${second.x - first.x} = ${fmtConst(m)}.`,
    ],
    success: `Yes. Down the table, Δy / Δx = ${fmtConst(m)}.`,
    stimulus: {
      type: "table",
      xHeader: "x",
      yHeader: "y",
      rows: rows.map((row) => ({ x: String(row.x), y: String(row.y) })),
    },
    spec: { kind: "value", value: m, context: "slope-table", m, b: rat(b), messages },
    correctText: math(fmtConst(m)),
    plainCorrect: fmtConst(m),
    keypad: "slope",
  });
}

function rateOfChange(rng: Rng, mode: GenMode): Question {
  const story = makeStory(rng);
  const messages: ValueSpec["messages"] = {
    "rate-sign": story.story.increasing
      ? `The amount is increasing, so the slope is positive ${story.rate}, not −${story.rate}.`
      : `The amount is decreasing, so the slope is −${story.rate}, not ${story.rate}.`,
    "rate-used-start-value": `${story.start} is the starting amount, the y-intercept. The rate of change is ${fmtConst(story.m)}.`,
  };
  return valueQuestion({
    skillId: "rate-of-change",
    rng,
    mode,
    prompt: `${story.story.tell(story.rate, story.start)} What is the slope of y versus x?`,
    hint: "The slope is the change for one step in x. Use a negative slope when the quantity is decreasing.",
    steps: [
      story.story.increasing ? `It increases by ${story.rate} for each one increase in x.` : `It decreases by ${story.rate} for each one increase in x.`,
      `Starting amount ${story.start} is b, not the slope.`,
      `Slope = ${fmtConst(story.m)}.`,
    ],
    success: `Yes. The rate of change is ${fmtConst(story.m)}.`,
    stimulus: none(),
    spec: { kind: "value", value: story.m, context: "rate", m: story.m, b: story.b, start: story.b, messages },
    correctText: math(fmtConst(story.m)),
    plainCorrect: fmtConst(story.m),
    keypad: "number",
  });
}

function yInterceptMeaning(rng: Rng): Question {
  const story = makeStory(rng);
  const correct = story.story.interceptMeans(story.start);
  const mc = buildMc(rng, correct, [
    {
      label: story.story.slopeMeans(story.rate),
      misconception: "m-b-confused",
      message: `That's the slope: the change for each step. The y-intercept is the value when x = 0, which is ${story.start}.`,
    },
    {
      label: "The value when y is 0",
      misconception: "wrong-axis-intercept",
      message: "When y is 0 you're on the x-axis. The y-intercept is the value when x is 0.",
    },
    {
      label: `The amount after exactly ${story.rate} steps`,
      misconception: "rate-used-start-value",
      message: `The intercept is the start, before any steps. After some steps, both the rate and the start are mixed in.`,
    },
  ]);
  if (!mc) throw new Error("intercept meaning");
  return finish({
    skillId: "y-intercept-meaning",
    prompt: `${story.story.tell(story.rate, story.start)} The equation is ${math(fmtSlopeIntercept(story.m, story.b))}. What does the y-intercept mean?`,
    hint: "Set x to 0 in the story. What quantity is left?",
    steps: [
      "The y-intercept is the output when the input is 0.",
      `Here that starting value is ${story.start}.`,
      `The ${story.rate} is the rate, which is the slope, not the intercept.`,
    ],
    success: `Yes. ${correct}.`,
    correctText: correct,
    stimulus: none(),
    ...mc,
  });
}

function slopeIntercept(rng: Rng, mode: GenMode): Question {
  const m = pick(rng, SLOPES);
  const b = rat(ri(rng, -6, 6));
  if (rIsZero(m) && rIsZero(b)) return slopeIntercept(rng, mode);
  const equation = fmtSlopeIntercept(m, b);
  const messages = lineMessages(m, b, { x: 0, y: b.n });
  if (chance(rng, 0.55)) {
    const identifySlope = chance(rng, 0.5);
    const spec: ValueSpec = {
      kind: "value",
      value: identifySlope ? m : b,
      context: identifySlope ? "identify-m" : "identify-b",
      m,
      b,
      messages: {
        "m-b-confused": identifySlope
          ? `${fmtConst(b)} is the y-intercept, the constant. The slope is the coefficient of x: ${fmtConst(m)}.`
          : `${fmtConst(m)} is the slope, the number with x. The y-intercept is the constant: ${fmtConst(b)}.`,
        "slope-sign": `The sign in front of x stays with the slope. m is ${fmtConst(m)}.`,
        "intercept-sign": `The constant's sign is part of the intercept. b is ${fmtConst(b)}.`,
      },
    };
    return valueQuestion({
      skillId: "slope-intercept",
      rng,
      mode,
      prompt: identifySlope
        ? `In ${math(equation)}, what is the slope?`
        : `In ${math(equation)}, what is the y-intercept?`,
      hint: identifySlope ? "The slope is the number multiplying x, sign included." : "The y-intercept is the constant term, sign included. It is where x = 0.",
      steps: identifySlope
        ? [`Write the equation as y = mx + b.`, `m = ${fmtConst(m)}.`, `b = ${fmtConst(b)}.`]
        : [`When x = 0, y = ${fmtConst(b)}.`, `So the y-intercept is ${fmtConst(b)}.`, `The slope is separate: ${fmtConst(m)}.`],
      success: identifySlope ? `Yes. The slope is ${fmtConst(m)}.` : `Yes. The y-intercept is ${fmtConst(b)}.`,
      stimulus: none(),
      spec,
      correctText: math(fmtConst(identifySlope ? m : b)),
      plainCorrect: fmtConst(identifySlope ? m : b),
      keypad: "number",
    });
  }
  const spec: LineSpec = { kind: "line", line: lineFromSlope(m, b), form: "slope-intercept", m, b, messages };
  return lineQuestion({
    skillId: "slope-intercept",
    rng,
    mode,
    prompt: `Write the slope-intercept equation of the line with slope ${math(fmtConst(m))} and y-intercept ${math(fmtConst(b))}.`,
    hint: "Slope-intercept form is y = mx + b. Put the slope with x and the intercept as the constant.",
    steps: [`m = ${fmtConst(m)}.`, `b = ${fmtConst(b)}.`, `So ${equation}.`],
    success: `Yes. ${equation}.`,
    stimulus: none(),
    spec,
    allowMc: true,
  });
}

function graphEquation(rng: Rng): Question {
  const visible = visibleLine(rng);
  const { m, b, line, points } = visible;
  const first = points[0];
  const second = points.find((point) => point.x !== first?.x) ?? points[1];
  if (!first || !second) throw new Error("plot points");
  const messages = {
    ...lineMessages(m, b),
    "needs-two-points": `Plot the y-intercept (0, ${fmtConst(b)}) and one more point using the slope ${fmtConst(m)}.`,
    "point-not-on-line": "One point fits and the other doesn't. Recount the rise and the run from the intercept.",
  };
  return finish({
    skillId: "graph-equation",
    prompt: `Graph ${math(fmtSlopeIntercept(m, b))}. Plot any two points on the line.`,
    hint: `Start at the y-intercept (0, ${fmtConst(b)}). Then use the slope: rise ${m.n}, run ${m.d}.`,
    steps: [
      `y-intercept: (0, ${fmtConst(b)}).`,
      `From there, rise ${m.n} and run ${m.d}.`,
      `For example, (${first.x}, ${first.y}) and (${second.x}, ${second.y}) are both on the line.`,
    ],
    success: "Those points are on the line. The intercept plus the slope determines all of it.",
    correctText: math(fmtSlopeIntercept(m, b)),
    stimulus: none(),
    input: { type: "plot", xMin: -5, xMax: 5, yMin: -5, yMax: 5, maxPoints: 2 },
    spec: { kind: "plot", line, m, b, sample: [first, second], messages },
    model: { type: "points", points: [first, second] },
  });
}

function equationFromLine(args: {
  skillId: SkillId;
  rng: Rng;
  mode: GenMode;
  m: Rational;
  b: Rational;
  prompt: string;
  hint: string;
  steps: string[];
  stimulus: Stimulus;
  point?: Pt;
  signMis?: LineSpec["signMis"];
  relation?: LineSpec["relation"];
  sourceSlope?: Rational;
  form?: LineForm;
  pointSlopeText?: string;
}): Question {
  const line = lineFromSlope(args.m, args.b);
  const messages = lineMessages(args.m, args.b, args.point);
  if (args.form === "point-slope") {
    messages["wrong-form"] = "That's the same line. Point-slope form looks like y − y₁ = m(x − x₁). Use the slope and a point on the line.";
  }
  if (args.form === "standard") {
    messages["wrong-form"] = "That's the same line. Standard form has both variable terms on one side and a constant on the other: Ax + By = C.";
  }
  if (args.form === "slope-intercept") {
    messages["wrong-form"] = "That's the same line. Slope-intercept form has y by itself: y = mx + b.";
  }
  const spec: LineSpec = {
    kind: "line",
    line,
    form: args.form ?? "any",
    m: args.m,
    b: args.b,
    point: args.point,
    signMis: args.signMis,
    relation: args.relation,
    sourceSlope: args.sourceSlope,
    messages,
  };
  return lineQuestion({
    skillId: args.skillId,
    rng: args.rng,
    mode: args.mode,
    prompt: args.prompt,
    hint: args.hint,
    steps: args.steps,
    success: `Yes. ${fmtSlopeIntercept(args.m, args.b)} describes that line.`,
    stimulus: args.stimulus,
    spec,
    allowMc: args.form !== "point-slope",
    pointSlopeText: args.pointSlopeText,
  });
}

function equationGraph(rng: Rng, mode: GenMode): Question {
  const visible = visibleLine(rng);
  const { m, b, points } = visible;
  const anchor = points.find((point) => point.x === 0) ?? { x: 0, y: b.n / b.d };
  return equationFromLine({
    skillId: "equation-graph",
    rng,
    mode,
    m,
    b,
    point: { x: anchor.x, y: anchor.y },
    prompt: "Write an equation of the graphed line. y = mx + b is perfect. An equivalent equation counts.",
    hint: "Read b where the line crosses the y-axis. Then count rise over run for m.",
    steps: [
      `The line crosses the y-axis at (0, ${fmtConst(b)}), so b = ${fmtConst(b)}.`,
      `The slope is ${fmtConst(m)}.`,
      `Equation: ${fmtSlopeIntercept(m, b)}.`,
    ],
    stimulus: graph([{ kind: "slope", m, b }], { hideTriangleUntilHint: true, triangle: triangleFor(m, points) }),
  });
}

function equationPoints(rng: Rng, mode: GenMode): Question {
  const m = pick(rng, SLOPES.filter((slope) => !rIsZero(slope)));
  const pair = pointPair(rng, m);
  const b = rSub(rat(pair.y), rMul(m, rat(pair.x)));
  return equationFromLine({
    skillId: "equation-points",
    rng,
    mode,
    m,
    b,
    point: { x: pair.x, y: pair.y },
    signMis: "subtraction-order",
    prompt: `Write an equation of the line through ${math(`(${pair.x}, ${pair.y})`)} and ${math(`(${pair.x2}, ${pair.y2})`)}. Any equivalent form is fine.`,
    hint: "Find the slope first, with the same subtraction order on both coordinates. Then plug either point into y = mx + b and solve for b.",
    steps: [
      `Slope = (${show(pair.y2)} − ${show(pair.y)}) / (${show(pair.x2)} − ${show(pair.x)}) = ${fmtConst(m)}.`,
      `Plug in (${pair.x}, ${pair.y}): ${pair.y} = (${fmtConst(m)})(${pair.x}) + b.`,
      `b = ${fmtConst(b)}. Equation: ${fmtSlopeIntercept(m, b)}.`,
    ],
    stimulus: none(),
  });
}

function equationSlopePoint(rng: Rng, mode: GenMode): Question {
  const m = pick(rng, SLOPES.filter((slope) => !rIsZero(slope)));
  let x = ri(rng, -4, 4);
  const y = ri(rng, -5, 5);
  if (x === 0) x = 2;
  const b = rSub(rat(y), rMul(m, rat(x)));
  return equationFromLine({
    skillId: "equation-slope-point",
    rng,
    mode,
    m,
    b,
    point: { x, y },
    prompt: `A line has slope ${math(fmtConst(m))} and passes through ${math(`(${x}, ${y})`)}. Write an equation for the line.`,
    hint: "y = mx + b still works. Substitute the point for x and y, and the slope for m, then solve for b. The point's y is b only when x is 0.",
    steps: [
      `${y} = (${fmtConst(m)})(${x}) + b.`,
      `${y} = ${fmtConst(rMul(m, rat(x)))} + b.`,
      `b = ${fmtConst(b)}. Equation: ${fmtSlopeIntercept(m, b)}.`,
    ],
    stimulus: none(),
  });
}

function equationTable(rng: Rng, mode: GenMode): Question {
  const m = pick(rng, GRAPH_SLOPES.filter((slope) => !rIsZero(slope)));
  const b = ri(rng, -3, 4);
  const start = pick(rng, [0, m.d, -m.d]);
  const rows = tableRows(m, b, start);
  const first = rows[0];
  if (!first) throw new Error("row");
  return equationFromLine({
    skillId: "equation-table",
    rng,
    mode,
    m,
    b: rat(b),
    point: { x: first.x, y: first.y },
    signMis: "subtraction-order",
    prompt: "Write an equation for the linear function in the table.",
    hint: "Slope is Δy / Δx between two rows. If a row has x = 0, that y is the intercept. Otherwise plug a row into y = mx + b.",
    steps: [
      `Slope from the first two rows is ${fmtConst(m)}.`,
      `Using (${first.x}, ${first.y}) gives b = ${b}.`,
      `Equation: ${fmtSlopeIntercept(m, rat(b))}.`,
    ],
    stimulus: { type: "table", xHeader: "x", yHeader: "y", rows: rows.map((row) => ({ x: String(row.x), y: String(row.y) })) },
  });
}

function equationWord(rng: Rng, mode: GenMode): Question {
  const story = makeStory(rng);
  return equationFromLine({
    skillId: "equation-word",
    rng,
    mode,
    m: story.m,
    b: story.b,
    prompt: `${story.story.tell(story.rate, story.start)} Write an equation for y in terms of x.`,
    hint: "The rate, with a sign, is m. The starting amount is b. Then y = mx + b.",
    steps: [
      `Rate of change m = ${fmtConst(story.m)}.`,
      `Starting value b = ${story.start}.`,
      `Equation: ${fmtSlopeIntercept(story.m, story.b)}.`,
    ],
    stimulus: none(),
  });
}

function pointSlope(rng: Rng, mode: GenMode): Question {
  const m = pick(rng, GRAPH_SLOPES.filter((slope) => !rIsZero(slope)));
  let x = ri(rng, -4, 4);
  let y = ri(rng, -4, 4);
  if (x === 0) x = chance(rng, 0.5) ? -2 : 3;
  if (y === 0) y = chance(rng, 0.5) ? -3 : 2;
  const text = fmtPointSlope(m, x, y);
  const b = rSub(rat(y), rMul(m, rat(x)));
  const alt = fmtPointSlope(m, x + m.d, y + m.n);
  const question = equationFromLine({
    skillId: "point-slope",
    rng,
    mode,
    m,
    b,
    point: { x, y },
    form: "point-slope",
    pointSlopeText: text,
    prompt: `Write a point-slope equation for the line with slope ${math(fmtConst(m))} through ${math(`(${x}, ${y})`)}.`,
    hint: "Point-slope form is y − y₁ = m(x − x₁). Subtract each coordinate. If a coordinate is negative, the minus becomes a plus.",
    steps: [
      `m = ${fmtBareSlope(m)}, and the point is (${x}, ${y}).`,
      `Subtract the coordinates: ${text}.`,
      y < 0 ? `Because y₁ is negative, y − (${y}) is written y + ${-y}.` : `y − ${y} stays a subtraction.`,
    ],
    stimulus: none(),
  });
  question.alsoAccept = [...new Set([...(question.alsoAccept ?? []), alt, alt.replace(/\s+/g, "")])];
  return question;
}

function standardForm(rng: Rng, mode: GenMode): Question {
  const m = pick(rng, GRAPH_SLOPES.filter((slope) => !rIsZero(slope) && Math.abs(slope.n) < 5));
  const b = rat(pick(rng, [-3, -2, -1, 1, 2, 3, 4]));
  const line = lineFromSlope(m, b);
  const standard = fmtStandard(line);
  const slopeText = fmtSlopeIntercept(m, b);
  const toStandard = chance(rng, 0.5);
  if (toStandard) {
    return equationFromLine({
      skillId: "standard-form",
      rng,
      mode,
      m,
      b,
      form: "standard",
      prompt: `Rewrite ${math(slopeText)} in standard form, Ax + By = C. Any equivalent multiple is fine if A, B, and C are integers and the variables are on one side.`,
      hint: "Move the x term to the same side as y, then clear any fraction by multiplying through. Make the first coefficient positive if you can.",
      steps: [
        `Start with ${slopeText}.`,
        "Move every variable term to one side so the other side is a constant.",
        `One standard form is ${standard}.`,
      ],
      stimulus: none(),
    });
  }
  return equationFromLine({
    skillId: "standard-form",
    rng,
    mode,
    m,
    b,
    form: "slope-intercept",
    prompt: `Rewrite ${math(standard)} in slope-intercept form.`,
    hint: "Solve for y. Move the x term, then divide by the coefficient of y.",
    steps: [
      `Start with ${standard}.`,
      "Isolate the y term, then divide so y has a coefficient of 1.",
      `Slope-intercept form: ${slopeText}.`,
    ],
    stimulus: none(),
  });
}

function intercepts(rng: Rng, mode: GenMode): Question {
  const m = pick(rng, GRAPH_SLOPES.filter((slope) => !rIsZero(slope)));
  let xInt = ri(rng, -4, 4);
  if (xInt === 0) xInt = 3;
  const b = rMul(rNeg(m), rat(xInt));
  const askX = chance(rng, 0.5);
  const value = askX ? rat(xInt) : b;
  const other = askX ? b : rat(xInt);
  const equation = chance(rng, 0.5) ? fmtSlopeIntercept(m, b) : fmtStandard(lineFromSlope(m, b));
  const messages: ValueSpec["messages"] = {
    "wrong-axis-intercept": askX
      ? `${fmtConst(b)} is the y-intercept, where x = 0. The x-intercept is where y = 0, which is ${fmtConst(rat(xInt))}.`
      : `${xInt} is the x-intercept, where y = 0. The y-intercept is the value at x = 0: ${fmtConst(b)}.`,
    "intercept-sign": `The sign came out backward. The ${askX ? "x" : "y"}-intercept is ${fmtConst(value)}.`,
  };
  const steps = askX
    ? [`Set y = 0.`, `0 = (${fmtConst(m)})x + ${fmtConst(b)}.`, `x = ${fmtConst(rat(xInt))}.`]
    : [`Set x = 0.`, `y = ${fmtConst(b)}.`, `The y-intercept is ${fmtConst(b)}. The x-intercept is the other one: ${xInt}.`];
  return valueQuestion({
    skillId: "intercepts",
    rng,
    mode,
    prompt: `What is the ${askX ? "x" : "y"}-intercept of ${math(equation)}? You can enter the number or the point.`,
    hint: askX ? "The x-intercept is where y = 0. Substitute 0 for y and solve for x." : "The y-intercept is where x = 0. In y = mx + b it is b. In standard form, cover x and solve for y.",
    steps,
    success: askX ? `Yes. The line crosses the x-axis at (${fmtConst(rat(xInt))}, 0).` : `Yes. The line crosses the y-axis at (0, ${fmtConst(b)}).`,
    stimulus: graph([{ kind: "slope", m, b }]),
    spec: { kind: "value", value, context: "intercept", m, b, other, axis: askX ? "x" : "y", messages },
    correctText: askX ? math(`(${fmtConst(rat(xInt))}, 0)`) : math(`(0, ${fmtConst(b)})`),
    plainCorrect: fmtConst(value),
    keypad: "number",
    allowMc: true,
  });
}

function horizontalVertical(rng: Rng, mode: GenMode): Question {
  const vertical = chance(rng, 0.5);
  const k = ri(rng, -4, 4);
  const px = ri(rng, -4, 4);
  const py = ri(rng, -4, 4);
  if (chance(rng, 0.5)) {
    const spec: ValueSpec = {
      kind: "value",
      value: vertical ? null : rat(0),
      context: "horizontal",
      m: vertical ? undefined : rat(0),
      messages: slopeMessages(vertical ? null : rat(0), "horizontal"),
    };
    return valueQuestion({
      skillId: "horizontal-vertical",
      rng,
      mode,
      prompt: vertical
        ? `What is the slope of the line ${math(`x = ${k}`)}?`
        : `What is the slope of the line ${math(`y = ${k}`)}?`,
      hint: "Horizontal lines are flat: slope 0. Vertical lines go straight up and down: slope undefined.",
      steps: vertical
        ? ["x = a number is a vertical line.", "Vertical lines do not have a numeric rise/run.", "The slope is undefined."]
        : ["y = a number is a horizontal line.", "The height never changes, so the rise is 0.", "The slope is 0."],
      success: vertical ? "Yes. Vertical lines have undefined slope." : "Yes. Horizontal lines have slope 0.",
      stimulus: vertical ? graph([{ kind: "vertical", x: k }]) : graph([{ kind: "slope", m: rat(0), b: rat(k) }]),
      spec,
      correctText: vertical ? "undefined" : math("0"),
      plainCorrect: vertical ? "undefined" : "0",
      keypad: "slope",
    });
  }
  const m = rat(0);
  const b = rat(vertical ? py : py);
  if (vertical) {
    const line = lineFromVertical(px);
    const messages = lineMessages(rat(1), rat(0), { x: px, y: py });
    messages["horizontal-vertical-swapped"] = `The line is vertical through x = ${px}. Vertical lines are x = a number, not y = a number.`;
    messages.unclassified = `Use the x-coordinate that stays fixed. The equation is x = ${px}.`;
    const spec: LineSpec = { kind: "line", line, form: "any", m: null, point: { x: px, y: py }, messages };
    return lineQuestion({
      skillId: "horizontal-vertical",
      rng,
      mode,
      prompt: `Write the equation of the vertical line through ${math(`(${px}, ${py})`)}.`,
      hint: "Vertical lines hold x constant. Use the x-coordinate of the point.",
      steps: [`The point has x = ${px}.`, "Every point on the line has that same x.", `Equation: x = ${px}.`],
      success: `Yes. x = ${px}. The y-coordinate can be anything, so it doesn't go in the equation.`,
      stimulus: none(),
      spec,
      pointSlopeText: undefined,
    });
  }
  return equationFromLine({
    skillId: "horizontal-vertical",
    rng,
    mode,
    m,
    b,
    point: { x: px, y: py },
    prompt: `Write the equation of the horizontal line through ${math(`(${px}, ${py})`)}.`,
    hint: "Horizontal lines hold y constant. Use the y-coordinate of the point. The slope is 0.",
    steps: [`The point has y = ${py}.`, "A horizontal line keeps that y.", `Equation: y = ${py}.`],
    stimulus: none(),
  });
}

function parallelPerpendicular(rng: Rng, mode: GenMode): Question {
  const safeSource = pick(rng, [rat(2), rat(3), rat(4), rat(-2), rat(-3), rat(1, 2), rat(2, 3), rat(3, 2), rat(-1, 2), rat(-3, 2), rat(3, 4), rat(-3, 4), rat(3, 5)]);
  const perp = rNeg(rDiv(rat(1), safeSource));
  const askPerp = chance(rng, 0.55);
  const target = askPerp ? perp : safeSource;
  if (chance(rng, 0.55)) {
    const messages: ValueSpec["messages"] = {
      "parallel-used-perpendicular": `That's the perpendicular slope. Parallel lines keep ${fmtConst(safeSource)}.`,
      "perpendicular-same-slope": `${fmtConst(safeSource)} would stay parallel. Flip it and change the sign to get ${fmtConst(perp)}.`,
      "perpendicular-sign-only": `Negating gives ${fmtConst(rNeg(safeSource))}. You also have to flip the fraction. Perpendicular slope: ${fmtConst(perp)}.`,
      "perpendicular-reciprocal-only": `The flip without the sign change isn't there yet. Perpendicular slope: ${fmtConst(perp)}.`,
      "slope-sign": `Parallel lines do not change the sign. The slope stays ${fmtConst(safeSource)}.`,
      "rise-run-flipped": `Flipping the fraction without thinking about parallel versus perpendicular misses the question. ${askPerp ? `Perpendicular is ${fmtConst(perp)}.` : `Parallel stays ${fmtConst(safeSource)}.`}`,
    };
    return valueQuestion({
      skillId: "parallel-perpendicular",
      rng,
      mode,
      prompt: askPerp
        ? `What slope is perpendicular to ${math(fmtSlopeIntercept(safeSource, rat(ri(rng, -2, 3))))}?`
        : `What slope is parallel to ${math(fmtSlopeIntercept(safeSource, rat(ri(rng, -2, 3))))}?`,
      hint: askPerp ? "Flip the slope fraction and change the sign. 2/3 becomes −3/2." : "Parallel lines have the exact same slope, including the sign.",
      steps: askPerp
        ? [`Original slope: ${fmtConst(safeSource)}.`, "Flip the fraction and change the sign.", `Perpendicular slope: ${fmtConst(perp)}.`]
        : [`Original slope: ${fmtConst(safeSource)}.`, "Parallel copies that slope.", `Slope: ${fmtConst(safeSource)}.`],
      success: askPerp ? `Yes. The negative reciprocal is ${fmtConst(perp)}.` : `Yes. Parallel slopes match: ${fmtConst(safeSource)}.`,
      stimulus: none(),
      spec: { kind: "value", value: target, context: askPerp ? "perpendicular" : "parallel", sourceSlope: safeSource, m: target, messages },
      correctText: math(fmtConst(target)),
      plainCorrect: fmtConst(target),
      keypad: "slope",
    });
  }
  let x = ri(rng, -3, 3);
  const y = ri(rng, -3, 3);
  if (x === 0) x = 2;
  const b = rSub(rat(y), rMul(target, rat(x)));
  const original = fmtSlopeIntercept(safeSource, rat(1));
  return equationFromLine({
    skillId: "parallel-perpendicular",
    rng,
    mode,
    m: target,
    b,
    point: { x, y },
    relation: askPerp ? "perpendicular" : "parallel",
    sourceSlope: safeSource,
    prompt: askPerp
      ? `Write an equation of the line perpendicular to ${math(original)} that passes through ${math(`(${x}, ${y})`)}.`
      : `Write an equation of the line parallel to ${math(original)} that passes through ${math(`(${x}, ${y})`)}.`,
    hint: askPerp
      ? `Use slope ${fmtConst(perp)}, then plug the point into y = mx + b to find b.`
      : `Keep the slope ${fmtConst(safeSource)}. Then use the point to find a new intercept.`,
    steps: [
      askPerp ? `Perpendicular slope = ${fmtConst(perp)}.` : `Parallel slope = ${fmtConst(safeSource)}.`,
      `${y} = (${fmtConst(target)})(${x}) + b.`,
      `Equation: ${fmtSlopeIntercept(target, b)}.`,
    ],
    stimulus: none(),
  });
}

function interpretContext(rng: Rng, mode: GenMode): Question {
  const story = makeStory(rng);
  if (chance(rng, 0.5)) {
    const correct = story.story.slopeMeans(story.rate);
    const mc = buildMc(rng, correct, [
      {
        label: story.story.interceptMeans(story.start),
        misconception: "m-b-confused",
        message: `That's the y-intercept, the start. The slope is the rate: ${story.story.slopeMeans(story.rate).charAt(0).toLowerCase()}${story.story.slopeMeans(story.rate).slice(1)}.`,
      },
      {
        label: "The moment the quantity hits zero",
        misconception: "wrong-axis-intercept",
        message: "Hitting zero is about an intercept on the x-axis. The slope tells how the quantity changes per step, not when it runs out.",
      },
      {
        label: story.story.increasing ? `The quantity decreases by ${story.rate} each step` : `The quantity increases by ${story.rate} each step`,
        misconception: "rate-sign",
        message: story.story.increasing
          ? "The story is increasing, so the slope is positive. Don't describe it as a decrease."
          : "The story is decreasing, so the slope is negative. Don't describe it as an increase.",
      },
    ]);
    if (!mc) throw new Error("context");
    return finish({
      skillId: "interpret-context",
      prompt: `${story.story.tell(story.rate, story.start)} In ${math(fmtSlopeIntercept(story.m, story.b))}, what does the slope mean?`,
      hint: "The slope is the change in y for one more x. Say it with the units from the story, and keep the direction.",
      steps: [
        `m = ${fmtConst(story.m)}.`,
        story.story.slopeMeans(story.rate) + ".",
        `b = ${story.start} is the start, not the slope.`,
      ],
      success: `Yes. ${correct}.`,
      correctText: correct,
      stimulus: none(),
      ...mc,
    });
  }
  const steps = ri(rng, 2, 6);
  const value = rAdd(rMul(story.m, rat(steps)), story.b);
  const messages: ValueSpec["messages"] = {
    "forgot-start": `The rate times ${steps} is only part of it. Add the starting ${story.start}. The total is ${fmtConst(value)}.`,
    "rate-used-start-value": `${story.start} is only the start. After ${steps} steps you also add the change: ${fmtConst(value)}.`,
    "rate-sign": `Check the direction before you multiply. The result after ${steps} steps is ${fmtConst(value)}.`,
  };
  return valueQuestion({
    skillId: "interpret-context",
    rng,
    mode,
    prompt: `${story.story.tell(story.rate, story.start)} What is y when x = ${steps}?`,
    hint: "Multiply the rate by the number of steps, then add the starting amount. Keep a decrease negative.",
    steps: [
      `Change = ${fmtConst(story.m)} · ${steps} = ${fmtConst(rMul(story.m, rat(steps)))}.`,
      `Add the start: ${fmtConst(rMul(story.m, rat(steps)))} + ${story.start}.`,
      `y = ${fmtConst(value)}.`,
    ],
    success: `Yes. After ${steps} steps, y = ${fmtConst(value)}.`,
    stimulus: none(),
    spec: { kind: "value", value, context: "predict", m: story.m, b: story.b, input: rat(steps), start: story.b, messages },
    correctText: math(fmtConst(value)),
    plainCorrect: fmtConst(value),
    keypad: "number",
    allowMc: true,
  });
}

export function generateQuestion(skillId: SkillId, rng: Rng, mode: GenMode = "practice"): Question {
  switch (skillId) {
    case "what-is-function":
      return whatIsFunction(rng);
    case "function-notation":
      return functionNotation(rng);
    case "evaluate-function":
      return evaluateFunction(rng, mode);
    case "slope-graph":
      return slopeGraph(rng, mode);
    case "slope-points":
      return slopePoints(rng, mode);
    case "slope-table":
      return slopeTable(rng, mode);
    case "rate-of-change":
      return rateOfChange(rng, mode);
    case "y-intercept-meaning":
      return yInterceptMeaning(rng);
    case "slope-intercept":
      return slopeIntercept(rng, mode);
    case "graph-equation":
      return graphEquation(rng);
    case "equation-graph":
      return equationGraph(rng, mode);
    case "equation-points":
      return equationPoints(rng, mode);
    case "equation-slope-point":
      return equationSlopePoint(rng, mode);
    case "equation-table":
      return equationTable(rng, mode);
    case "equation-word":
      return equationWord(rng, mode);
    case "point-slope":
      return pointSlope(rng, mode);
    case "standard-form":
      return standardForm(rng, mode);
    case "intercepts":
      return intercepts(rng, mode);
    case "horizontal-vertical":
      return horizontalVertical(rng, mode);
    case "parallel-perpendicular":
      return parallelPerpendicular(rng, mode);
    case "interpret-context":
      return interpretContext(rng, mode);
    default: {
      const exhaustive: never = skillId;
      return exhaustive;
    }
  }
}

export function diagnosticQuestions(seed: number): Question[] {
  return SKILLS.map((skill, index) => generateQuestion(skill.id, makeRngSeed(seed, index), "diagnostic"));
}

export function questionsForSkill(skillId: SkillId, seed: number, count: number, mode: GenMode): Question[] {
  return Array.from({ length: count }, (_, index) => generateQuestion(skillId, makeRngSeed(seed, index + 1), mode));
}

function makeRngSeed(seed: number, index: number): Rng {
  const mixed = (seed + index * 9973 + 17) >>> 0;
  return makeRng(mixed === 0 ? 1 : mixed);
}
