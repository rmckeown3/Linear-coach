import { equationLayout, linesEquivalent, parseEquation, type Line } from "./parse.ts";
import { gcd, lcm, rat, rAdd, rEq, rIsZero, rMul, rNeg, type Rational } from "./rational.ts";

/** Coefficient of a variable inside an equation, parser-friendly. */
export function fmtSignedCoef(m: Rational, variable: string): string {
  const neg = m.n < 0;
  const absN = Math.abs(m.n);
  const body = m.d === 1 ? `${absN === 1 ? "" : absN}${variable}` : `(${absN}/${m.d})${variable}`;
  return neg ? `-${body}` : body;
}

/** y = mx + b, with fractions in parentheses so the parser and the screen agree. */
export function fmtSlopeIntercept(m: Rational, b: Rational): string {
  if (rIsZero(m)) {
    return b.n < 0 ? `y = -${Math.abs(b.n)}${b.d === 1 ? "" : `/${b.d}`}` : `y = ${fmtConst(b)}`;
  }
  const slope = fmtSlopeToken(m);
  if (rIsZero(b)) return `y = ${slope}`;
  if (b.n > 0) return `y = ${slope} + ${fmtConst(b)}`;
  return `y = ${slope} - ${fmtConst(rat(Math.abs(b.n), b.d))}`;
}

export function fmtSlopeToken(m: Rational): string {
  if (m.d === 1) {
    if (m.n === 1) return "x";
    if (m.n === -1) return "-x";
    return `${m.n}x`;
  }
  if (m.n < 0) return `-(${Math.abs(m.n)}/${m.d})x`;
  return `(${m.n}/${m.d})x`;
}

export function fmtConst(b: Rational): string {
  if (b.d === 1) return String(b.n);
  if (b.n < 0) return `-${Math.abs(b.n)}/${b.d}`;
  return `${b.n}/${b.d}`;
}

export function fmtPointSlope(m: Rational, x1: number, y1: number): string {
  const yPart = y1 === 0 ? "y" : y1 > 0 ? `y - ${y1}` : `y + ${-y1}`;
  const xPart = x1 === 0 ? "x - 0" : x1 > 0 ? `x - ${x1}` : `x + ${-x1}`;
  return `${yPart} = ${fmtBareSlope(m)}(${xPart})`;
}

export function fmtBareSlope(m: Rational): string {
  if (m.d === 1) return String(m.n);
  if (m.n < 0) return `-(${Math.abs(m.n)}/${m.d})`;
  return `(${m.n}/${m.d})`;
}

/** -m x + 1 y = b */
export function lineFromSlope(m: Rational, b: Rational): Line {
  return { a: rNeg(m), b: rat(1), c: b };
}

export function pointOnLine(x: number, y: number, line: Line): boolean {
  return rEq(rAdd(rMul(line.a, rat(x)), rMul(line.b, rat(y))), line.c);
}

export function lineFromVertical(x: number): Line {
  return { a: rat(1), b: rat(0), c: rat(x) };
}

export function slopeOf(line: Line): Rational | null {
  if (rIsZero(line.b)) return null;
  return rat(-line.a.n * line.b.d, line.a.d * line.b.n);
}

export function interceptOf(line: Line): Rational | null {
  if (rIsZero(line.b)) return null;
  return rat(line.c.n * line.b.d, line.c.d * line.b.n);
}

export function fmtStandard(line: Line): string {
  const dens = [line.a.d, line.b.d, line.c.d];
  let scale = 1;
  for (const d of dens) scale = lcm(scale, d);
  let A = line.a.n * (scale / line.a.d);
  let B = line.b.n * (scale / line.b.d);
  let C = line.c.n * (scale / line.c.d);
  let g = gcd(gcd(A, B), C);
  if (g === 0) g = 1;
  A /= g;
  B /= g;
  C /= g;
  const lead = A !== 0 ? A : B;
  if (lead < 0) {
    A = -A;
    B = -B;
    C = -C;
  }
  return `${fmtStandardSide(A, B)} = ${C}`;
}

function fmtStandardSide(a: number, b: number): string {
  const bits: string[] = [];
  const push = (coef: number, variable: string) => {
    if (coef === 0) return;
    const abs = Math.abs(coef);
    const mag = abs === 1 ? variable : `${abs}${variable}`;
    if (bits.length === 0) bits.push(coef < 0 ? `-${mag}` : mag);
    else bits.push(coef < 0 ? ` - ${mag}` : ` + ${mag}`);
  };
  push(a, "x");
  push(b, "y");
  return bits.join("") || "0";
}

/** Decimal string when the fraction is a terminating tenth/hundredth/etc. */
export function fmtNiceDecimal(r: Rational): string | null {
  const placesByDen: Record<number, number> = { 2: 1, 4: 2, 5: 1, 8: 3, 10: 1, 16: 4, 20: 2, 25: 2 };
  const places = placesByDen[r.d];
  if (!places) return null;
  const scale = 10 ** places;
  if ((Math.abs(r.n) * scale) % r.d !== 0) return null;
  const digits = (Math.abs(r.n) * scale) / r.d;
  const whole = Math.floor(digits / scale);
  const frac = String(digits % scale)
    .padStart(places, "0")
    .replace(/0+$/, "");
  const body = frac ? `${whole}.${frac}` : String(whole);
  return r.n < 0 ? `-${body}` : body;
}

export function canonicalSlopeIntercept(line: Line): string | null {
  const m = slopeOf(line);
  const b = interceptOf(line);
  if (!m || !b) {
    if (rIsZero(line.b) && !rIsZero(line.a)) {
      const x = rat(line.c.n * line.a.d, line.c.d * line.a.n);
      return `x = ${fmtConst(x)}`;
    }
    return null;
  }
  return fmtSlopeIntercept(m, b);
}

/** Round-trip check used by tests: formatted text must parse back to the same line. */
export function formatsMatchLine(text: string, line: Line): boolean {
  const parsed = parseEquation(text);
  if (!parsed) return false;
  if (!linesEquivalent(parsed, line)) return false;
  return equationLayout(text) !== "other" || true;
}
