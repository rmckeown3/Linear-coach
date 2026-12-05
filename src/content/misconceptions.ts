export const MISCONCEPTIONS = {
  "rise-run-flipped": {
    title: "Rise and run got swapped",
    plain: "Slope is rise over run: how far the line moves up or down, divided by how far it moves across. Flipping that fraction gives the reciprocal, not the slope.",
  },
  "slope-sign": {
    title: "The slope sign flipped",
    plain: "Uphill from left to right is a positive slope. Downhill from left to right is negative. The sign is part of the slope, not a decoration.",
  },
  "subtraction-order": {
    title: "The subtractions didn't match",
    plain: "When you subtract the y-values and the x-values, both subtractions have to run in the same direction. Mixing the order flips the sign of the slope.",
  },
  "m-b-confused": {
    title: "Slope and intercept got swapped",
    plain: "In y = mx + b, m is the slope (with x) and b is the y-intercept (the constant). They are different jobs.",
  },
  "wrong-axis-intercept": {
    title: "That intercept is on the other axis",
    plain: "The y-intercept is where the line crosses the y-axis, when x is 0. The x-intercept is where it crosses the x-axis, when y is 0.",
  },
  "undefined-vs-zero": {
    title: "Zero and undefined got swapped",
    plain: "A horizontal line has slope 0. A vertical line has undefined slope. Flat is zero. Straight up and down is undefined.",
  },
  "point-slope-sign": {
    title: "A sign slipped in point-slope form",
    plain: "Point-slope form subtracts each coordinate: y − y₁ = m(x − x₁). If the coordinate is already negative, subtracting it turns into plus.",
  },
  "function-notation-multiply": {
    title: "f(x) is not f times x",
    plain: "The parentheses in f(3) mean 'use 3 as the input.' They do not mean multiplication. f is the name of the rule, not a number you multiply.",
  },
  "notation-is-slope": {
    title: "That number is the input",
    plain: "In f(3), the 3 is the input you substitute. It is not automatically the slope or the intercept.",
  },
  "input-output-swapped": {
    title: "Input and output got reversed",
    plain: "A function can send two different inputs to the same output. What it cannot do is send one input to two outputs. Inputs are the x-values.",
  },
  "failed-vertical-line-test": {
    title: "That input has two outputs",
    plain: "If one x shows up with two different y-values, it is not a function. A vertical line fails that test. A horizontal line passes it.",
  },
  "line-means-function": {
    title: "Not every line is a function",
    plain: "Most lines are functions, but a vertical line is not. Being straight is not the test. One output per input is the test.",
  },
  "evaluate-dropped-negative": {
    title: "The negative input got dropped",
    plain: "A negative input has to stay negative when you substitute. f(−3) is not the same as f(3).",
  },
  "evaluate-sign": {
    title: "A sign changed during substitution",
    plain: "Copy the signs from the expression, then substitute. The constant keeps its own sign, and a negative coefficient stays negative.",
  },
  "evaluate-arithmetic": {
    title: "That was add, and this step is multiply",
    plain: "In an expression like 4x, the 4 and the x are multiplied. Add the constant only after that multiplication.",
  },
  "evaluate-grouped": {
    title: "The constant got pulled inside",
    plain: "In mx + b you multiply m by the input first, then add b. The constant is not inside the multiplication.",
  },
  "point-used-as-intercept": {
    title: "A point's y was used as the intercept",
    plain: "The y-intercept is the y-value when x is 0. If the point you were given has a different x, its y is not b. Plug the point in and solve for b.",
  },
  "parallel-used-perpendicular": {
    title: "That slope is for a perpendicular line",
    plain: "Parallel lines have the same slope. The negative reciprocal is the perpendicular slope, so it turns the line 90 degrees.",
  },
  "perpendicular-same-slope": {
    title: "That slope is parallel, not perpendicular",
    plain: "The same slope keeps a line parallel. A perpendicular line needs the negative reciprocal: flip the fraction and change the sign.",
  },
  "perpendicular-sign-only": {
    title: "The slope was negated, but not flipped",
    plain: "Changing the sign is only half of a perpendicular slope. Also flip the fraction. The slope 2/3 becomes −3/2, not −2/3.",
  },
  "perpendicular-reciprocal-only": {
    title: "The fraction flipped, but the sign didn't",
    plain: "The reciprocal is the flip. Perpendicular also changes the sign. 2/3 becomes −3/2, not 3/2.",
  },
  "horizontal-vertical-swapped": {
    title: "Horizontal and vertical got swapped",
    plain: "A horizontal line holds y constant, so its equation is y = a number. A vertical line holds x constant, so its equation is x = a number.",
  },
  "intercept-sign": {
    title: "The intercept's sign flipped",
    plain: "The intercept keeps the sign you get from the equation or the graph. Crossing below the origin is negative. Crossing above it is positive.",
  },
  "wrong-intercept": {
    title: "Right slant, wrong intercept",
    plain: "The slope matches, but the line is shifted. Anchor it at the y-intercept, or plug a known point into y = mx + b and solve for b.",
  },
  "rate-sign": {
    title: "The rate should have the other sign",
    plain: "If the quantity is increasing, the slope is positive. If it is decreasing, the slope is negative. The sign tells the direction.",
  },
  "rate-used-start-value": {
    title: "That number is the starting amount",
    plain: "The starting amount is the y-intercept. The rate of change is how much the quantity changes for each one step in x. That rate is the slope.",
  },
  "forgot-start": {
    title: "The starting amount got left out",
    plain: "Multiply the rate by the number of steps, then add the starting amount. The start is still part of the total.",
  },
  "wrong-form": {
    title: "Right line, different form",
    plain: "That equation graphs as the same line, but this question asks for a specific form. Match that form and it's yours.",
  },
  "point-not-on-line": {
    title: "A point missed the line",
    plain: "Every point you plot has to satisfy the equation. Check one point you trust, then count the slope to the next one.",
  },
  "needs-two-points": {
    title: "A line needs two points",
    plain: "One point isn't enough to lock a line. Plot a second point using the slope, or plot both intercepts.",
  },
  unsure: {
    title: "Marked as not sure",
    plain: "That's a fair call. We'll treat it as a gap and practice it on purpose.",
  },
  unclassified: {
    title: "Not the match yet",
    plain: "The answer doesn't match the line or the value. Walk the steps once with these numbers — the miss is usually one operation, not the whole idea.",
  },
} as const;

export type MisconceptionId = keyof typeof MISCONCEPTIONS;
