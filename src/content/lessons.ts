import { rat } from "../math/rational.ts";
import type { SkillId } from "./skills.ts";
import { math } from "./text.ts";
import type { Stimulus } from "./types.ts";

export interface Lesson {
  skillId: SkillId;
  minutes: number;
  idea: string;
  paragraphs: string[];
  examplePrompt: string;
  exampleSteps: string[];
  exampleAnswer: string;
  stimulus: Stimulus;
  watchouts: { title: string; detail: string }[];
}

const none: Stimulus = { type: "none" };

function lineGraph(rise: number, run: number, b: number): Stimulus {
  return {
    type: "graph",
    xMin: -5,
    xMax: 5,
    yMin: -5,
    yMax: 5,
    lines: [{ kind: "slope", m: rat(rise, run), b: rat(b) }],
    triangle: { x: 0, y: b, run, rise },
    points: [
      { x: 0, y: b, label: "b" },
      { x: run, y: b + rise },
    ],
  };
}

export const LESSONS: Record<SkillId, Lesson> = {
  "what-is-function": {
    skillId: "what-is-function",
    minutes: 3,
    idea: "A function gives exactly one output for each input.",
    paragraphs: [
      "Think of a function as a rule. You hand it an input, usually x, and it hands back one output. Not two. Not sometimes one and sometimes another.",
      "Outputs are allowed to repeat. Two different inputs can land on the same y. What breaks a function is one input landing on two outputs.",
      "On a graph, that is the vertical line test. If a vertical line hits the graph twice, that x has two y-values, so it is not a function. Horizontal lines pass. Vertical lines fail.",
    ],
    examplePrompt: "Is the set {(1, 4), (2, 4), (3, 5)} a function? What about {(1, 4), (1, 9)}?",
    exampleSteps: [
      "In the first set, x = 1, 2, and 3 each appear once. y = 4 repeats, and that is allowed.",
      "In the second set, x = 1 is paired with both 4 and 9.",
      "One input, two outputs. That is not a function.",
    ],
    exampleAnswer: "The first set is a function. The second is not.",
    stimulus: none,
    watchouts: [
      { title: "Repeating y", detail: "A repeated output does not break a function. A repeated input with a different output does." },
      { title: "Vertical lines", detail: "Straight does not mean function. A vertical line is straight and fails the test." },
    ],
  },
  "function-notation": {
    skillId: "function-notation",
    minutes: 3,
    idea: "f(x) means the output of the rule named f when the input is x.",
    paragraphs: [
      "f is a name, like a label on the rule. It is not a number you multiply. f(3) is read 'f of 3': use 3 as the input.",
      "The number in the parentheses is the input. It is not automatically the slope, and it is not the intercept.",
      `If ${math("f(x) = 2x − 1")}, then ${math("f(3)")} means the output when x is 3. You still have to do the arithmetic.`,
    ],
    examplePrompt: `What does ${math("f(5)")} mean if ${math("f(x) = 4x + 1")}?`,
    exampleSteps: [
      "f is the name of the function.",
      "5 is the input, the value that replaces x.",
      "f(5) is the output of that rule. It is not 'f times 5'.",
    ],
    exampleAnswer: "The output when the input is 5.",
    stimulus: none,
    watchouts: [
      { title: "f times x", detail: "Parentheses here do not mean multiplication. They mean 'plug this in'." },
      { title: "Swapped meaning", detail: "f(5) starts with the input 5. You are finding the output, not the input that makes the output 5." },
    ],
  },
  "evaluate-function": {
    skillId: "evaluate-function",
    minutes: 4,
    idea: "Replace x, multiply, then add the constant. Keep every sign.",
    paragraphs: [
      "Evaluating means substituting. Write the input in place of x, then follow the operations in order: multiply by the coefficient, then add the constant.",
      "Negative inputs need parentheses. 2 times −3 is −6, not 6. Dropping the negative is the most common miss on this skill.",
      "The constant stays outside the multiplication. In 2x − 5 you do not multiply the 5 by the input.",
    ],
    examplePrompt: `If ${math("f(x) = 2x − 5")}, find ${math("f(−3)")}.`,
    exampleSteps: [
      "Substitute: 2(−3) − 5.",
      "Multiply first: 2(−3) = −6.",
      "Then add the constant: −6 − 5 = −11.",
    ],
    exampleAnswer: "−11",
    stimulus: none,
    watchouts: [
      { title: "Dropped negative", detail: "f(−3) is not f(3). The sign of the input has to survive the substitution." },
      { title: "Add instead of multiply", detail: "4x means 4 times x. Add only the constant, after the multiplication." },
    ],
  },
  "slope-graph": {
    skillId: "slope-graph",
    minutes: 4,
    idea: "Slope is rise over run. Uphill is positive. Downhill is negative.",
    paragraphs: [
      "Pick two points where the line crosses the grid. Rise is how far you move vertically from the first to the second. Run is how far you move horizontally.",
      "Up is a positive rise. Down is a negative rise. Right is a positive run. From left to right, a climbing line has a positive slope and a falling line has a negative slope.",
      "A slope triangle on the graph makes the count obvious. This line rises 2 and runs 1, so the slope is 2.",
    ],
    examplePrompt: "What is the slope of the line in the graph?",
    exampleSteps: [
      "The line passes through (0, 1) and (1, 3).",
      "Rise = 3 − 1 = 2. Run = 1 − 0 = 1.",
      "Slope = 2/1 = 2. The line climbs, so the sign stays positive.",
    ],
    exampleAnswer: "2",
    stimulus: lineGraph(2, 1, 1),
    watchouts: [
      { title: "Rise and run swapped", detail: "Run over rise is the reciprocal. A slope of 2 becomes 1/2 if you flip the fraction." },
      { title: "Sign", detail: "Counting upward on a downhill line flips the sign. Look at the line from left to right before you decide." },
    ],
  },
  "slope-points": {
    skillId: "slope-points",
    minutes: 4,
    idea: "Slope = (y₂ − y₁) / (x₂ − x₁), with the same order in both subtractions.",
    paragraphs: [
      "Two points determine a slope. Label one of them point 1 and the other point 2. It does not matter which is which, as long as you stay consistent.",
      "Subtract the y-values in that order. Subtract the x-values in that same order. Then divide.",
      "If the slope comes out negative, the line falls as x increases. That can be the right answer. Don't 'fix' a negative by swapping the order of only one subtraction.",
    ],
    examplePrompt: "Find the slope through (1, 2) and (4, 8).",
    exampleSteps: [
      "Let (1, 2) be point 1 and (4, 8) be point 2.",
      "y: 8 − 2 = 6. x: 4 − 1 = 3.",
      "Slope = 6/3 = 2.",
    ],
    exampleAnswer: "2",
    stimulus: none,
    watchouts: [
      { title: "Mixed subtraction order", detail: "Doing 8 − 2 on the y's but 1 − 4 on the x's flips the sign. Both subtractions have to face the same direction." },
      { title: "Upside-down fraction", detail: "The y change goes on top. Putting the x change on top gives the reciprocal." },
    ],
  },
  "slope-table": {
    skillId: "slope-table",
    minutes: 3,
    idea: "In a table, slope is the change in the y column over the change in the x column.",
    paragraphs: [
      "A linear table changes by the same amount in y every time x changes by the same amount. You only need two rows to find the slope. A third row is a good check.",
      "Read down the table, or up the table, but do both columns the same way. Δy on top, Δx on the bottom.",
      "The first y-value is not the slope. It might be the intercept, if that row has x = 0.",
    ],
    examplePrompt: "Find the slope of this table.",
    exampleSteps: [
      "From x = 0 to x = 2, Δx = 2.",
      "From y = 1 to y = 5, Δy = 4.",
      "Slope = 4/2 = 2. The next row, (4, 9), checks out: another +2 in x and +4 in y.",
    ],
    exampleAnswer: "2",
    stimulus: {
      type: "table",
      xHeader: "x",
      yHeader: "y",
      rows: [
        { x: "0", y: "1" },
        { x: "2", y: "5" },
        { x: "4", y: "9" },
      ],
    },
    watchouts: [
      { title: "Columns swapped", detail: "Dividing the x change by the y change flips the fraction." },
      { title: "Using one cell", detail: "A single number in the table is not the slope. You need a change between two rows." },
    ],
  },
  "rate-of-change": {
    skillId: "rate-of-change",
    minutes: 3,
    idea: "In a story, the slope is the rate: how much y changes for one more x.",
    paragraphs: [
      "If a quantity increases by a constant amount each hour, week, or mile, that amount is the slope. If it decreases by a constant amount, the slope is negative.",
      "The starting amount is not the rate. It is the y-intercept, the value when x is 0.",
      "Units help. '3 gallons per minute' is a rate. '40 gallons already in the tank' is a starting amount.",
    ],
    examplePrompt: "A tank holds 40 gallons and drains 3 gallons per minute. What is the slope of gallons left versus minutes?",
    exampleSteps: [
      "Gallons left is decreasing, so the slope is negative.",
      "It changes by 3 gallons for each 1 minute.",
      "Slope = −3. The 40 is the starting amount, not the slope.",
    ],
    exampleAnswer: "−3",
    stimulus: none,
    watchouts: [
      { title: "Missing the sign", detail: "A decrease is a negative rate. Writing 3 instead of −3 says the tank is filling." },
      { title: "Using the start", detail: "The number you begin with is b. The slope is the per-step change." },
    ],
  },
  "y-intercept-meaning": {
    skillId: "y-intercept-meaning",
    minutes: 3,
    idea: "The y-intercept is the output when the input is zero. In a story, that is the starting value.",
    paragraphs: [
      "On a graph, the y-intercept is where the line crosses the y-axis. The x-coordinate there is 0.",
      "In y = mx + b, b is that value. A fee you pay before anything else happens, money you already saved, or the height of a candle before it burns are all y-intercepts.",
      "It is not the rate, and it is not the moment the quantity hits zero. Hitting zero is the other intercept.",
    ],
    examplePrompt: "A ride costs $4 to start plus $2 per mile, so y = 2x + 4. What does 4 mean?",
    exampleSteps: [
      "x is miles, y is the fare.",
      "When x = 0, no miles have happened yet, and y = 4.",
      "4 is the starting charge. 2 is the slope, the dollars per mile.",
    ],
    exampleAnswer: "The $4 starting charge.",
    stimulus: none,
    watchouts: [
      { title: "Mixing m and b", detail: "The number with x is the rate. The constant is the start." },
      { title: "Wrong axis", detail: "The y-intercept happens when x is 0, not when y is 0." },
    ],
  },
  "slope-intercept": {
    skillId: "slope-intercept",
    minutes: 4,
    idea: "y = mx + b. m is the slope. b is the y-intercept. Signs belong to the numbers they sit on.",
    paragraphs: [
      "Slope-intercept form solves for y. The coefficient of x is the slope. The constant is the y-intercept.",
      "y = −3x + 5 has slope −3 and intercept 5. The negative sign sticks to the 3. It does not float over and attach to the 5.",
      "y = 5 and y = x are still slope-intercept. The first has slope 0. The second has slope 1 and intercept 0.",
    ],
    examplePrompt: `In ${math("y = −3x + 5")}, name the slope and the y-intercept.`,
    exampleSteps: [
      "The form is y = mx + b.",
      "m = −3, the number with x.",
      "b = 5, the constant. The intercept is the point (0, 5).",
    ],
    exampleAnswer: "Slope −3, y-intercept 5.",
    stimulus: lineGraph(-3, 1, 5),
    watchouts: [
      { title: "Swapped jobs", detail: "In y = −3x + 5, 5 is not the slope. It has no x next to it." },
      { title: "Dropped sign", detail: "−3x does not have slope 3. The sign is part of m." },
    ],
  },
  "graph-equation": {
    skillId: "graph-equation",
    minutes: 4,
    idea: "Plot the y-intercept, then use the slope as a set of steps to a second point.",
    paragraphs: [
      "From y = mx + b, start at (0, b) on the y-axis. That is one point you already know.",
      "The slope tells the step to the next point. Rise by the numerator, run by the denominator. For slope −1/2, go down 1 and right 2, or up 1 and left 2.",
      "Two correct points determine the line. You do not have to use the intercept, but it is the easiest first point.",
    ],
    examplePrompt: "Graph y = (1/2)x + 1.",
    exampleSteps: [
      "Intercept: plot (0, 1).",
      "Slope 1/2 means rise 1, run 2. From (0, 1), go to (2, 2).",
      "Draw the line through those two points. It also passes through (4, 3).",
    ],
    exampleAnswer: "The line through (0, 1) and (2, 2).",
    stimulus: lineGraph(1, 2, 1),
    watchouts: [
      { title: "Slope step backward", detail: "Rise is vertical. Run is horizontal. Swapping them plots the reciprocal slope." },
      { title: "Starting at the wrong place", detail: "If you start at (b, 0) instead of (0, b), you plotted the intercept on the wrong axis." },
    ],
  },
  "equation-graph": {
    skillId: "equation-graph",
    minutes: 4,
    idea: "Read b off the y-axis, count the slope, then write y = mx + b.",
    paragraphs: [
      "Find where the line crosses the y-axis. That y-value is b. If it crosses below the origin, b is negative.",
      "Count a slope triangle between two lattice points. That count is m, sign included.",
      "Write y = mx + b. Any equivalent equation is the same line, but slope-intercept is the direct read.",
    ],
    examplePrompt: "Write an equation for the graphed line.",
    exampleSteps: [
      "The line crosses the y-axis at (0, −1), so b = −1.",
      "From (0, −1) to (1, 1), the rise is 2 and the run is 1. m = 2.",
      "Equation: y = 2x − 1.",
    ],
    exampleAnswer: "y = 2x − 1",
    stimulus: {
      type: "graph",
      xMin: -5,
      xMax: 5,
      yMin: -5,
      yMax: 5,
      lines: [{ kind: "slope", m: rat(2), b: rat(-1) }],
      triangle: { x: 0, y: -1, run: 1, rise: 2 },
    },
    watchouts: [
      { title: "Intercept sign", detail: "A crossing below the x-axis is a negative b. Don't report the distance as positive and drop the sign." },
      { title: "Swapped m and b", detail: "The crossing value is b. The triangle gives m. They are not interchangeable." },
    ],
  },
  "equation-points": {
    skillId: "equation-points",
    minutes: 4,
    idea: "Find the slope from the two points, then solve for b using either point.",
    paragraphs: [
      "First get m with the two-point slope formula. Same subtraction order on x and y.",
      "Then pick one of the points and substitute into y = mx + b. You know y, m, and x. The only unknown is b.",
      "Check the second point in your finished equation. If it doesn't land, the slope order or the algebra for b slipped.",
    ],
    examplePrompt: "Write an equation for the line through (1, 2) and (3, 8).",
    exampleSteps: [
      "m = (8 − 2) / (3 − 1) = 6/2 = 3.",
      "Use (1, 2): 2 = 3(1) + b, so b = −1.",
      "Equation: y = 3x − 1. Check: when x = 3, y = 8. It matches.",
    ],
    exampleAnswer: "y = 3x − 1",
    stimulus: none,
    watchouts: [
      { title: "Using a y-value as b", detail: "The y of a point is the intercept only when that point has x = 0." },
      { title: "Sign from the slope", detail: "If the subtraction order flips, m flips, and the whole equation tilts the wrong way." },
    ],
  },
  "equation-slope-point": {
    skillId: "equation-slope-point",
    minutes: 4,
    idea: "You already have m. Plug the point into y = mx + b and solve for b.",
    paragraphs: [
      "A slope and one point are enough for a unique line. The point's y is not b unless the point sits on the y-axis.",
      "Write y₁ = m x₁ + b and solve. Subtract m x₁ from both sides.",
      "Point-slope form is a shortcut for the same idea: y − y₁ = m(x − x₁). Expanding it gives slope-intercept form.",
    ],
    examplePrompt: "Slope 2, through (3, 1). Write y = mx + b.",
    exampleSteps: [
      "1 = 2(3) + b.",
      "1 = 6 + b, so b = −5.",
      "Equation: y = 2x − 5.",
    ],
    exampleAnswer: "y = 2x − 5",
    stimulus: none,
    watchouts: [
      { title: "Point used as intercept", detail: "Writing y = 2x + 1 uses the point's y as b. That line passes through (0, 1), not (3, 1)." },
      { title: "Arithmetic on b", detail: "b = y₁ − m x₁. Adding m x₁ instead of subtracting moves the line the wrong direction." },
    ],
  },
  "equation-table": {
    skillId: "equation-table",
    minutes: 4,
    idea: "A linear table is two points with a header. Find m, then b.",
    paragraphs: [
      "Choose two rows and compute Δy / Δx. If the table is linear, every pair of rows gives the same slope.",
      "If a row shows x = 0, that y is b and you are done. Otherwise substitute any row into y = mx + b.",
      "Use a row you didn't use for the slope as a check.",
    ],
    examplePrompt: "Write the equation for the table.",
    exampleSteps: [
      "From (0, −2) to (2, 2), slope = 4/2 = 2.",
      "The row x = 0 says b = −2.",
      "Equation: y = 2x − 2. The row (4, 6) checks: 2(4) − 2 = 6.",
    ],
    exampleAnswer: "y = 2x − 2",
    stimulus: {
      type: "table",
      xHeader: "x",
      yHeader: "y",
      rows: [
        { x: "0", y: "−2" },
        { x: "2", y: "2" },
        { x: "4", y: "6" },
      ],
    },
    watchouts: [
      { title: "First cell as slope", detail: "The first y is not m. m is a change between rows." },
      { title: "Column order", detail: "Change in y over change in x. Not the other way around." },
    ],
  },
  "equation-word": {
    skillId: "equation-word",
    minutes: 4,
    idea: "Translate the rate to m and the starting amount to b.",
    paragraphs: [
      "Name the variables before you write the equation. x is usually the thing that steps (hours, weeks, miles). y is the quantity you are tracking.",
      "The constant rate, with a sign, is m. Decreasing stories get a negative m. The amount already there when x is 0 is b.",
      "Then y = mx + b. Read it back in words to see if it matches the story.",
    ],
    examplePrompt: "Brayden has $20 and saves $5 each week. Write an equation for dollars saved after x weeks.",
    exampleSteps: [
      "The rate is +5 dollars per week, so m = 5.",
      "He starts with 20, so b = 20.",
      "y = 5x + 20.",
    ],
    exampleAnswer: "y = 5x + 20",
    stimulus: none,
    watchouts: [
      { title: "Sign of the rate", detail: "Saving or filling is positive. Draining, burning, or dropping is negative." },
      { title: "Start and rate swapped", detail: "y = 20x + 5 would mean he saves $20 a week and started with $5. That is a different story." },
    ],
  },
  "point-slope": {
    skillId: "point-slope",
    minutes: 4,
    idea: "y − y₁ = m(x − x₁). You subtract each coordinate. A negative coordinate flips that minus into a plus.",
    paragraphs: [
      "Point-slope form is useful when you know the slope and a point that is not the y-intercept. You don't have to solve for b first.",
      "The structure is always 'y minus the y-coordinate' and 'x minus the x-coordinate'. If the coordinate is −3, y − (−3) becomes y + 3.",
      "Any point on the same line can be used. The equations look different and still describe the same line. Expanding gives slope-intercept form.",
    ],
    examplePrompt: "Write a point-slope equation with slope 4 through (2, −3).",
    exampleSteps: [
      "Start from y − y₁ = m(x − x₁).",
      "y − (−3) = 4(x − 2).",
      "That simplifies to y + 3 = 4(x − 2).",
    ],
    exampleAnswer: "y + 3 = 4(x − 2)",
    stimulus: none,
    watchouts: [
      { title: "Sign of the point", detail: "Writing y − 3 when y₁ is −3 forgets that subtracting a negative becomes addition." },
      { title: "Sign of the slope", detail: "The slope still carries its own sign. Don't negate m just because a coordinate is negative." },
    ],
  },
  "standard-form": {
    skillId: "standard-form",
    minutes: 4,
    idea: "Standard form is Ax + By = C. You can convert to and from y = mx + b without changing the line.",
    paragraphs: [
      "In standard form, the x and y terms sit on one side and a constant sits on the other. A, B, and C are usually integers, and A is positive when that's easy to arrange.",
      "From y = mx + b, move the x term across and clear fractions by multiplying through. y = (1/2)x + 3 becomes x − 2y = −6.",
      "Going the other way, solve for y. Move the x term, then divide by the coefficient of y. Multiples like 2x + 4y = 10 are the same line as x + 2y = 5.",
    ],
    examplePrompt: "Rewrite y = (1/2)x + 3 in standard form.",
    exampleSteps: [
      "Subtract (1/2)x from both sides: −(1/2)x + y = 3.",
      "Multiply through by 2: −x + 2y = 6.",
      "Multiply by −1 so the x coefficient is positive: x − 2y = −6.",
    ],
    exampleAnswer: "x − 2y = −6",
    stimulus: none,
    watchouts: [
      { title: "Right line, wrong form", detail: "y = (1/2)x + 3 is true, and it is not standard form. Move the variables to one side." },
      { title: "Sign when you move a term", detail: "A term changes sign when it crosses the equals sign. Dropping that sign changes the line." },
    ],
  },
  intercepts: {
    skillId: "intercepts",
    minutes: 4,
    idea: "The y-intercept is where x = 0. The x-intercept is where y = 0.",
    paragraphs: [
      "Cover the variable you are setting to zero and solve for the one that's left. For y = mx + b, the y-intercept is just b. The x-intercept is −b/m, as long as m isn't zero.",
      "In standard form Ax + By = C, the x-intercept is C/A and the y-intercept is C/B, again when those denominators aren't zero.",
      "Report a point if you want to be precise: the y-intercept is (0, b) and the x-intercept is (−b/m, 0).",
    ],
    examplePrompt: "Find both intercepts of y = 2x − 4.",
    exampleSteps: [
      "y-intercept: set x = 0. y = −4. Point (0, −4).",
      "x-intercept: set y = 0. 0 = 2x − 4, so x = 2.",
      "Point (2, 0).",
    ],
    exampleAnswer: "y-intercept −4, x-intercept 2.",
    stimulus: lineGraph(2, 1, -4),
    watchouts: [
      { title: "Axes swapped", detail: "Setting x = 0 finds the y-intercept. Setting y = 0 finds the x-intercept. They are not the same number." },
      { title: "Sign of −b/m", detail: "For y = 2x − 4, −b/m = −(−4)/2 = 2, not −2." },
    ],
  },
  "horizontal-vertical": {
    skillId: "horizontal-vertical",
    minutes: 3,
    idea: "Horizontal lines have slope 0 and equation y = k. Vertical lines have undefined slope and equation x = k.",
    paragraphs: [
      "A horizontal line stays at one height. The rise is 0, so the slope is 0. Its equation uses y, because y is the coordinate that doesn't change.",
      "A vertical line stays at one x-value. Run would be 0, and you can't divide by 0, so the slope is undefined. Its equation uses x.",
      "Zero and undefined are not interchangeable. Flat is zero. Straight up and down is undefined.",
    ],
    examplePrompt: "What is the slope of y = −2? What is the equation of the vertical line through (3, −1)?",
    exampleSteps: [
      "y = −2 is horizontal, so the slope is 0.",
      "The vertical line through (3, −1) keeps x equal to 3.",
      "Its equation is x = 3. The −1 does not appear, because y is free to change.",
    ],
    exampleAnswer: "Slope 0. Equation x = 3.",
    stimulus: {
      type: "graph",
      xMin: -5,
      xMax: 5,
      yMin: -5,
      yMax: 5,
      lines: [
        { kind: "slope", m: rat(0), b: rat(-2) },
        { kind: "vertical", x: 3 },
      ],
    },
    watchouts: [
      { title: "Zero versus undefined", detail: "Saying a vertical line has slope 0 describes a horizontal line instead." },
      { title: "x and y swapped", detail: "Horizontal is y = the constant height. Vertical is x = the constant column." },
    ],
  },
  "parallel-perpendicular": {
    skillId: "parallel-perpendicular",
    minutes: 4,
    idea: "Parallel lines share a slope. Perpendicular slopes are negative reciprocals.",
    paragraphs: [
      "Parallel lines never meet, and in the plane that means equal slopes. The intercepts can be different. Same slope, different b: parallel and distinct.",
      "Perpendicular lines meet at a right angle. Flip the slope fraction and change the sign. 2/3 becomes −3/2. 4 becomes −1/4. −2 becomes 1/2.",
      "Negating without flipping, or flipping without negating, does not give a right angle. You need both moves.",
    ],
    examplePrompt: "What slope is perpendicular to 2/3? What slope is parallel to it?",
    exampleSteps: [
      "Parallel copies the slope: 2/3.",
      "Flip 2/3 to get 3/2.",
      "Change the sign: −3/2. That is the perpendicular slope.",
    ],
    exampleAnswer: "Parallel 2/3. Perpendicular −3/2.",
    stimulus: none,
    watchouts: [
      { title: "Same slope for a right angle", detail: "Keeping the slope makes a parallel line, not a perpendicular one." },
      { title: "Only half the move", detail: "−2/3 is the original slope negated, not flipped. 3/2 is flipped but not negated. Perpendicular is −3/2." },
    ],
  },
  "interpret-context": {
    skillId: "interpret-context",
    minutes: 4,
    idea: "Say what the slope and intercept mean in the units of the story, then use them to predict.",
    paragraphs: [
      "The slope answers 'how does y change when x increases by 1?' Include the units and the direction. 'Drops 3 cm each hour' is a slope interpretation. 'Starts at 40 cm' is an intercept interpretation.",
      "To predict, multiply the rate by the number of steps and add the starting amount. Skipping the start, or treating the start as the whole answer, both miss the total.",
      "A negative slope in context means the quantity is decreasing. Don't describe it as an increase just because the number in the story was written as a positive '3 per hour'.",
    ],
    examplePrompt: "y = −3x + 40 models gallons left after x minutes. What does the slope mean, and how many gallons are left after 4 minutes?",
    exampleSteps: [
      "The slope −3 means the tank loses 3 gallons each minute.",
      "After 4 minutes, change = −3 · 4 = −12.",
      "Gallons left = −12 + 40 = 28.",
    ],
    exampleAnswer: "It loses 3 gallons per minute. After 4 minutes, 28 gallons are left.",
    stimulus: none,
    watchouts: [
      { title: "Slope described as the start", detail: "40 is where it began. −3 is how it changes. Interpreting 40 as the rate swaps m and b." },
      { title: "Forgetting the start in a prediction", detail: "4 times the rate is only the change. Add the gallons that were already there." },
    ],
  },
};
