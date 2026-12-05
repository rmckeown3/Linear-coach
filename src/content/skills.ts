export const SKILLS = [
  {
    id: "what-is-function",
    name: "What a function is",
    cluster: "Functions",
    blurb: "Each input has exactly one output.",
    standards: "8.F.A.1",
  },
  {
    id: "function-notation",
    name: "Function notation",
    cluster: "Functions",
    blurb: "What f(x) means, and what it doesn't.",
    standards: "HSF-IF.A.2",
  },
  {
    id: "evaluate-function",
    name: "Evaluating functions",
    cluster: "Functions",
    blurb: "Plug a number in and simplify.",
    standards: "HSF-IF.A.2",
  },
  {
    id: "slope-graph",
    name: "Slope from a graph",
    cluster: "Slope",
    blurb: "Rise over run, including the sign.",
    standards: "8.F.B.4",
  },
  {
    id: "slope-points",
    name: "Slope from two points",
    cluster: "Slope",
    blurb: "Subtract in the same order.",
    standards: "8.F.B.4",
  },
  {
    id: "slope-table",
    name: "Slope from a table",
    cluster: "Slope",
    blurb: "Change in y over change in x.",
    standards: "8.F.B.4",
  },
  {
    id: "rate-of-change",
    name: "Rate of change",
    cluster: "Slope",
    blurb: "Slope as a rate in a story.",
    standards: "8.F.B.4 · HSF-LE.A.1",
  },
  {
    id: "y-intercept-meaning",
    name: "Meaning of the y-intercept",
    cluster: "Context",
    blurb: "The value when x is zero.",
    standards: "HSF-LE.B.5",
  },
  {
    id: "slope-intercept",
    name: "Slope-intercept form",
    cluster: "Equations",
    blurb: "Read and write y = mx + b.",
    standards: "8.F.A.3 · HSF-LE.A.2",
  },
  {
    id: "graph-equation",
    name: "Graphing an equation",
    cluster: "Graphs",
    blurb: "Plot y = mx + b from intercept and slope.",
    standards: "8.F.B.4",
  },
  {
    id: "equation-graph",
    name: "Equation from a graph",
    cluster: "Equations",
    blurb: "Read slope and intercept off the line.",
    standards: "8.F.B.4 · HSF-LE.A.2",
  },
  {
    id: "equation-points",
    name: "Equation from two points",
    cluster: "Equations",
    blurb: "Slope first, then the intercept.",
    standards: "HSF-LE.A.2 · HSA-CED.A.2",
  },
  {
    id: "equation-slope-point",
    name: "Equation from slope and a point",
    cluster: "Equations",
    blurb: "The point's y is not always b.",
    standards: "HSA-CED.A.2 · HSF-LE.A.2",
  },
  {
    id: "equation-table",
    name: "Equation from a table",
    cluster: "Equations",
    blurb: "Turn a linear table into y = mx + b.",
    standards: "8.F.B.4 · HSF-LE.A.2",
  },
  {
    id: "equation-word",
    name: "Equation from a word problem",
    cluster: "Equations",
    blurb: "Rate is m. Start value is b.",
    standards: "HSA-CED.A.2 · HSF-LE.A.2",
  },
  {
    id: "point-slope",
    name: "Point-slope form",
    cluster: "Equations",
    blurb: "y − y₁ = m(x − x₁).",
    standards: "HSA-CED.A.2",
  },
  {
    id: "standard-form",
    name: "Standard form",
    cluster: "Equations",
    blurb: "Ax + By = C, and converting forms.",
    standards: "HSA-CED.A.2 · 8.F.A.3",
  },
  {
    id: "intercepts",
    name: "X- and y-intercepts",
    cluster: "Graphs",
    blurb: "Where the line crosses each axis.",
    standards: "HSF-IF.C.7a · 8.F.A.3",
  },
  {
    id: "horizontal-vertical",
    name: "Horizontal and vertical lines",
    cluster: "Slope",
    blurb: "Zero slope versus undefined slope.",
    standards: "8.F.A.3 · 8.F.B.4",
  },
  {
    id: "parallel-perpendicular",
    name: "Parallel and perpendicular",
    cluster: "Slope",
    blurb: "Same slope, or negative reciprocals.",
    standards: "HSG-GPE.B.5",
  },
  {
    id: "interpret-context",
    name: "Slope and intercept in context",
    cluster: "Context",
    blurb: "Say what m and b mean in the story.",
    standards: "HSF-LE.B.5 · HSF-IF.B.4",
  },
] as const;

export type SkillId = (typeof SKILLS)[number]["id"];
export type Skill = (typeof SKILLS)[number];

export function skillById(id: SkillId): Skill {
  const found = SKILLS.find((skill) => skill.id === id);
  if (!found) throw new Error(`Unknown skill ${id}`);
  return found;
}

export const CLUSTERS = ["Functions", "Slope", "Equations", "Graphs", "Context"] as const;
