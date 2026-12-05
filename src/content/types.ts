import type { Line } from "../math/parse.ts";
import type { Rational } from "../math/rational.ts";
import type { MisconceptionId } from "./misconceptions.ts";
import type { SkillId } from "./skills.ts";

export type GenMode = "diagnostic" | "practice" | "mastery" | "test" | "quick";

export type GraphLine =
  | { kind: "slope"; m: Rational; b: Rational }
  | { kind: "vertical"; x: number };

export type Stimulus =
  | { type: "none" }
  | {
      type: "graph";
      xMin: number;
      xMax: number;
      yMin: number;
      yMax: number;
      lines: GraphLine[];
      points?: { x: number; y: number; label?: string }[];
      triangle?: { x: number; y: number; run: number; rise: number };
      hideTriangleUntilHint?: boolean;
    }
  | {
      type: "table";
      xHeader: string;
      yHeader: string;
      rows: { x: string; y: string }[];
    };

export type InputSpec =
  | { type: "mc"; choices: { id: string; label: string }[] }
  | { type: "text"; keypad: "number" | "slope" | "equation" }
  | { type: "plot"; xMin: number; xMax: number; yMin: number; yMax: number; maxPoints: number };

export type ValueContext =
  | "slope-graph"
  | "slope-points"
  | "slope-table"
  | "rate"
  | "evaluate"
  | "intercept"
  | "parallel"
  | "perpendicular"
  | "horizontal"
  | "identify-m"
  | "identify-b"
  | "predict";

export interface ValueSpec {
  kind: "value";
  value: Rational | null;
  context: ValueContext;
  m?: Rational;
  b?: Rational;
  input?: Rational;
  start?: Rational;
  sourceSlope?: Rational;
  other?: Rational | null;
  axis?: "x" | "y";
  messages?: Partial<Record<MisconceptionId, string>>;
}

export type LineForm = "any" | "slope-intercept" | "point-slope" | "standard";

export interface LineSpec {
  kind: "line";
  line: Line;
  form: LineForm;
  m?: Rational | null;
  b?: Rational;
  point?: { x: number; y: number };
  relation?: "parallel" | "perpendicular";
  sourceSlope?: Rational;
  signMis?: "slope-sign" | "subtraction-order" | "rate-sign";
  messages?: Partial<Record<MisconceptionId, string>>;
}

export interface PlotSpec {
  kind: "plot";
  line: Line;
  m: Rational | null;
  b: Rational | null;
  messages?: Partial<Record<MisconceptionId, string>>;
  sample: { x: number; y: number }[];
}

export interface McSpec {
  kind: "mc";
  correctId: string;
  wrong: Record<string, { misconception: MisconceptionId; message: string }>;
}

export type AnswerSpec = ValueSpec | LineSpec | PlotSpec | McSpec;

export type StudentResponse =
  | { type: "choice"; id: string }
  | { type: "text"; text: string }
  | { type: "points"; points: { x: number; y: number }[] }
  | { type: "unsure" };

export interface Question {
  id: string;
  skillId: SkillId;
  prompt: string;
  hint: string;
  steps: string[];
  success: string;
  correctText: string;
  stimulus: Stimulus;
  input: InputSpec;
  spec: AnswerSpec;
  model: StudentResponse;
  alsoAccept?: string[];
}

export interface GradeResult {
  correct: boolean;
  misconception: MisconceptionId | null;
  title: string;
  message: string;
  studentAnswerText: string;
  correctAnswerText: string;
}
