import { describe, expect, it } from "vitest";
import { canonicalSlopeIntercept, fmtPointSlope, fmtSlopeIntercept, fmtStandard, lineFromSlope } from "./format.ts";
import {
  equationLayout,
  linesEquivalent,
  matchPointSlope,
  parseEquation,
  parseLooseNumber,
  parsePoint,
} from "./parse.ts";
import { rat, rEq } from "./rational.ts";

function lineOf(input: string) {
  const line = parseEquation(input);
  expect(line, input).not.toBeNull();
  return line!;
}

describe("equation equivalence", () => {
  it("accepts rearranged slope-intercept forms", () => {
    const forms = ["y=2x+3", "y = 3 + 2x", "y=2*x+3", "Y = 2X + 3", "y=+2x+3"];
    const first = lineOf(forms[0]);
    for (const form of forms) {
      expect(linesEquivalent(first, lineOf(form)), form).toBe(true);
    }
  });

  it("accepts standard form and multiples", () => {
    const base = lineOf("y=2x+3");
    for (const form of ["2x - y = -3", "-2x + y = 3", "4x - 2y = -6", "2x - y + 3 = 0"]) {
      expect(linesEquivalent(base, lineOf(form)), form).toBe(true);
    }
    expect(linesEquivalent(base, lineOf("y=3x+2"))).toBe(false);
  });

  it("accepts fractions, decimals, and sign placement", () => {
    const base = lineOf("y=(1/2)x-1");
    for (const form of ["y=0.5x-1", "y=.5x-1", "y=x/2-1", "y=1/2x-1", "y = (1/2)x + -1"]) {
      expect(linesEquivalent(base, lineOf(form)), form).toBe(true);
    }
    const neg = lineOf("y=-(1/2)x+3");
    for (const form of ["y=-1/2x+3", "y=(-1/2)x+3", "y=1/-2x+3", "y=-0.5x+3"]) {
      expect(linesEquivalent(neg, lineOf(form)), form).toBe(true);
    }
  });

  it("treats point-slope as the same line when expanded", () => {
    const expanded = lineOf("y=2x-5");
    expect(linesEquivalent(expanded, lineOf("y-1=2(x-3)"))).toBe(true);
    expect(linesEquivalent(expanded, lineOf("y - 1 = 2(x - 3)"))).toBe(true);
    expect(linesEquivalent(lineOf("y+3=4(x-2)"), lineOf("y=4x-11"))).toBe(true);
  });

  it("keeps vertical and horizontal lines apart", () => {
    expect(linesEquivalent(lineOf("x=4"), lineOf("y=4"))).toBe(false);
    expect(linesEquivalent(lineOf("x=4"), lineOf("2x=8"))).toBe(true);
    expect(linesEquivalent(lineOf("y=-2"), lineOf("y+2=0"))).toBe(true);
    expect(linesEquivalent(lineOf("2x+3y=6"), lineOf("4x+6y=12"))).toBe(true);
    expect(linesEquivalent(lineOf("2x+3y=6"), lineOf("-2x-3y=-6"))).toBe(true);
    expect(linesEquivalent(lineOf("2x+3y=6"), lineOf("2x+3y=7"))).toBe(false);
  });
});

describe("loose numbers", () => {
  it("parses equivalent slope values", () => {
    const values = ["-1/2", "1/-2", "-0.5", "-.5", "-2/4", "-(1/2)", "(-1/2)"];
    for (const value of values) {
      const parsed = parseLooseNumber(value);
      expect(parsed, value).not.toBe("undefined");
      expect(parsed && parsed !== "undefined" && rEq(parsed, rat(-1, 2)), value).toBe(true);
    }
    expect(parseLooseNumber("undefined")).toBe("undefined");
    expect(parseLooseNumber("no slope")).toBe("undefined");
    expect(parseLooseNumber("zero")).toEqual(rat(0));
    expect(parseLooseNumber("0")).toEqual(rat(0));
  });

  it("parses points", () => {
    expect(parsePoint("(2, 3)")).toEqual({ x: rat(2), y: rat(3) });
    expect(parsePoint("(-1, 1/2)")).toEqual({ x: rat(-1), y: rat(1, 2) });
    expect(parsePoint("2, 3")).toBeNull();
  });
});

describe("layouts and formatters", () => {
  it("classifies forms", () => {
    expect(equationLayout("y = 2x + 3")).toBe("slope-intercept");
    expect(equationLayout("y = 3 + 2x")).toBe("slope-intercept");
    expect(equationLayout("2x + 3y = 6")).toBe("standard");
    expect(equationLayout("x - 2y = -6")).toBe("standard");
    expect(equationLayout("y + 3 = 4(x - 2)")).toBe("point-slope");
    expect(equationLayout("y = 2(x - 1)")).toBe("point-slope");
    expect(equationLayout("y = -2")).toBe("slope-intercept");
    expect(equationLayout("x = 4")).toBe("standard");
  });

  it("round-trips slope-intercept, point-slope, and standard form", () => {
    const samples = [
      [rat(2), rat(3)],
      [rat(-2), rat(5)],
      [rat(1), rat(0)],
      [rat(-1), rat(0)],
      [rat(1, 2), rat(3)],
      [rat(-1, 2), rat(-3)],
      [rat(2, 3), rat(-1)],
      [rat(0), rat(-2)],
      [rat(3, 4), rat(1, 2)],
    ] as const;
    for (const [m, b] of samples) {
      const text = fmtSlopeIntercept(m, b);
      const parsed = lineOf(text);
      expect(linesEquivalent(parsed, lineFromSlope(m, b)), text).toBe(true);
      expect(equationLayout(text), text).toBe("slope-intercept");
      const standard = fmtStandard(lineFromSlope(m, b));
      expect(linesEquivalent(lineOf(standard), lineFromSlope(m, b)), standard).toBe(true);
      expect(canonicalSlopeIntercept(lineFromSlope(m, b))).toBe(text);
    }
  });

  it("round-trips point-slope through the matcher and the line parser", () => {
    const text = fmtPointSlope(rat(-1, 2), 3, -4);
    expect(text).toBe("y + 4 = -(1/2)(x - 3)");
    const matched = matchPointSlope(text);
    expect(matched && rEq(matched.m, rat(-1, 2))).toBe(true);
    expect(matched && rEq(matched.x1, rat(3))).toBe(true);
    expect(matched && rEq(matched.y1, rat(-4))).toBe(true);
    expect(linesEquivalent(lineOf(text), lineOf("y = -(1/2)x - 5/2"))).toBe(true);
    expect(matchPointSlope("y - 2 = 3(x + 1)")).toMatchObject({
      m: rat(3),
      x1: rat(-1),
      y1: rat(2),
    });
  });
});
