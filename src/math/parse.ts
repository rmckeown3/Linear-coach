import {
  rat,
  rAdd,
  rDiv,
  rIsZero,
  rMul,
  rNeg,
  rSub,
  type Rational,
} from "./rational.ts";

export interface Coef {
  x: Rational;
  y: Rational;
  k: Rational;
}

export interface Line {
  a: Rational;
  b: Rational;
  c: Rational;
}

export function sanitizeMath(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[−–—]/g, "-")
    .replace(/\s+/g, "")
    .replace(/×/g, "*")
    .replace(/÷/g, "/");
}

function coef(x: Rational, y: Rational, k: Rational): Coef {
  return { x, y, k };
}

function addC(a: Coef, b: Coef): Coef {
  return coef(rAdd(a.x, b.x), rAdd(a.y, b.y), rAdd(a.k, b.k));
}

function subC(a: Coef, b: Coef): Coef {
  return coef(rSub(a.x, b.x), rSub(a.y, b.y), rSub(a.k, b.k));
}

function scaleC(a: Coef, s: Rational): Coef {
  return coef(rMul(a.x, s), rMul(a.y, s), rMul(a.k, s));
}

function mulC(a: Coef, b: Coef): Coef {
  const aVar = !rIsZero(a.x) || !rIsZero(a.y);
  const bVar = !rIsZero(b.x) || !rIsZero(b.y);
  if (aVar && bVar) throw new Error("nonlinear");
  if (!aVar) return scaleC(b, a.k);
  return scaleC(a, b.k);
}

class ParseFail extends Error {}

function parseExpression(s: string): Coef {
  let i = 0;
  const peek = () => s[i] ?? "";
  const isDigit = (ch: string) => ch >= "0" && ch <= "9";

  function parseUnsignedNumber(): Rational {
    const start = i;
    if (peek() !== "." && !isDigit(peek())) throw new ParseFail("number");
    if (peek() !== ".") {
      while (isDigit(peek())) i += 1;
    }
    if (peek() === ".") {
      i += 1;
      if (!isDigit(peek())) throw new ParseFail("decimal");
      while (isDigit(peek())) i += 1;
    }
    if (i === start) throw new ParseFail("number");
    let value = decimalToRat(s.slice(start, i));
    if (peek() === "/") {
      const mark = i;
      i += 1;
      if (isDigit(peek()) || peek() === "." || peek() === "+" || peek() === "-") {
        let sign = 1;
        if (peek() === "+") i += 1;
        else if (peek() === "-") {
          sign = -1;
          i += 1;
        }
        const den = parseUnsignedNumber();
        if (rIsZero(den)) throw new ParseFail("zero den");
        value = rDiv(value, den);
        if (sign < 0) value = rNeg(value);
      } else {
        i = mark;
      }
    }
    return value;
  }

  function parseFactor(): Coef {
    if (peek() === "(") {
      i += 1;
      const inner = parseExpr();
      if (peek() !== ")") throw new ParseFail("paren");
      i += 1;
      return inner;
    }
    if (peek() === "x" || peek() === "y") {
      const v = s[i];
      i += 1;
      let c = v === "x" ? coef(rat(1), rat(0), rat(0)) : coef(rat(0), rat(1), rat(0));
      if (peek() === "/") {
        i += 1;
        const den = parseUnsignedNumber();
        if (rIsZero(den)) throw new ParseFail("zero den");
        c = scaleC(c, rDiv(rat(1), den));
      }
      return c;
    }
    const num = parseUnsignedNumber();
    return coef(rat(0), rat(0), num);
  }

  function parseTerm(): Coef {
    let acc = parseFactor();
    while (peek() === "*" || peek() === "(" || peek() === "x" || peek() === "y") {
      if (peek() === "*") i += 1;
      acc = mulC(acc, parseFactor());
    }
    if (peek() === "/") {
      i += 1;
      const den = parseUnsignedNumber();
      if (rIsZero(den)) throw new ParseFail("zero den");
      acc = scaleC(acc, rDiv(rat(1), den));
    }
    return acc;
  }

  function parseExpr(): Coef {
    let acc: Coef;
    if (peek() === "+") {
      i += 1;
      acc = parseTerm();
    } else if (peek() === "-") {
      i += 1;
      acc = scaleC(parseTerm(), rat(-1));
    } else {
      acc = parseTerm();
    }
    while (peek() === "+" || peek() === "-") {
      let op = s[i];
      i += 1;
      if (op === "+" && peek() === "-") {
        op = "-";
        i += 1;
      } else if (op === "-" && peek() === "+") {
        i += 1;
      } else if (op === "-" && peek() === "-") {
        op = "+";
        i += 1;
      }
      const term = parseTerm();
      acc = op === "+" ? addC(acc, term) : subC(acc, term);
    }
    return acc;
  }

  if (!s) throw new ParseFail("empty");
  const value = parseExpr();
  if (i !== s.length) throw new ParseFail(`leftover ${s.slice(i)}`);
  return value;
}

function decimalToRat(str: string): Rational {
  const neg = str.startsWith("-");
  const body = neg ? str.slice(1) : str;
  const [wholeRaw, frac = ""] = body.split(".");
  const whole = wholeRaw ? Number(wholeRaw) : 0;
  if (!Number.isInteger(whole) || /[^\d]/.test(frac)) throw new ParseFail("decimal");
  const scale = 10 ** frac.length;
  const fracNum = frac ? Number(frac) : 0;
  const n = whole * scale + fracNum;
  return rat(neg ? -n : n, scale);
}

function splitEquals(s: string): [string, string] | null {
  let depth = 0;
  const indexes: number[] = [];
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (ch === "(") depth += 1;
    else if (ch === ")") depth -= 1;
    else if (ch === "=" && depth === 0) indexes.push(i);
  }
  if (indexes.length !== 1) return null;
  const at = indexes[0];
  return [s.slice(0, at), s.slice(at + 1)];
}

/** ax + by = c, or null when the input is not a single linear equation. */
export function parseEquation(input: string): Line | null {
  try {
    const s = sanitizeMath(input);
    const parts = splitEquals(s);
    if (!parts) return null;
    const left = parseExpression(parts[0]);
    const right = parseExpression(parts[1]);
    const diff = subC(left, right);
    if (rIsZero(diff.x) && rIsZero(diff.y)) return null;
    return { a: diff.x, b: diff.y, c: rNeg(diff.k) };
  } catch {
    return null;
  }
}

export function parseExpressionCoef(input: string): Coef | null {
  try {
    return parseExpression(sanitizeMath(input));
  } catch {
    return null;
  }
}

const UNDEFINED_WORDS = new Set([
  "undefined",
  "undef",
  "und",
  "noslope",
  "no-slope",
  "undefinedslope",
  "dne",
  "none",
  "vertical",
  "infinity",
  "∞",
]);

/** A slope or other single number, including the word "undefined". */
export function parseLooseNumber(input: string): Rational | "undefined" | null {
  const s = sanitizeMath(input);
  if (!s) return null;
  if (UNDEFINED_WORDS.has(s)) return "undefined";
  if (s === "zero") return rat(0);
  if (/[xy=]/.test(s)) return null;
  try {
    const c = parseExpression(s);
    if (!rIsZero(c.x) || !rIsZero(c.y)) return null;
    return c.k;
  } catch {
    return null;
  }
}

export function parsePoint(input: string): { x: Rational; y: Rational } | null {
  const s = sanitizeMath(input);
  const matched = s.match(/^\((-?[0-9.]+(?:\/-?[0-9.]+)?),(-?[0-9.]+(?:\/-?[0-9.]+)?)\)$/);
  if (!matched) return null;
  const x = parseLooseNumber(matched[1]);
  const y = parseLooseNumber(matched[2]);
  if (!x || x === "undefined" || !y || y === "undefined") return null;
  return { x, y };
}

export interface PointSlopeMatch {
  m: Rational;
  x1: Rational;
  y1: Rational;
}

/**
 * Recognizes y − y1 = m(x − x1), including y = m(x − x1) when y1 is 0
 * and signs folded into + .
 */
export function matchPointSlope(input: string): PointSlopeMatch | null {
  try {
    const s = sanitizeMath(input);
    let i = 0;
    const peek = () => s[i] ?? "";
    if (!s.startsWith("y")) return null;
    i = 1;
    let y1 = rat(0);
    if (peek() === "+" || peek() === "-") {
      const op = s[i];
      i += 1;
      const num = readSignedNumber();
      y1 = op === "-" ? num : rNeg(num);
    }
    if (peek() !== "=") return null;
    i += 1;
    let mSign = 1;
    if (peek() === "+") i += 1;
    else if (peek() === "-") {
      mSign = -1;
      i += 1;
    }
    let mAbs: Rational;
    if (peek() === "(" && s[i + 1] === "x") {
      mAbs = rat(1);
    } else if (peek() === "(") {
      i += 1;
      let innerSign = 1;
      if (peek() === "+") i += 1;
      else if (peek() === "-") {
        innerSign = -1;
        i += 1;
      }
      mAbs = readUnsignedNumberToken();
      if (innerSign < 0) mAbs = rNeg(mAbs);
      if (peek() !== ")") return null;
      i += 1;
    } else if (peek() === "x") {
      mAbs = rat(1);
    } else {
      mAbs = readUnsignedNumberToken();
    }
    const m = mSign < 0 ? rNeg(mAbs) : mAbs;
    if (peek() !== "(") return null;
    i += 1;
    if (peek() !== "x") return null;
    i += 1;
    let x1 = rat(0);
    if (peek() === "+" || peek() === "-") {
      const op = s[i];
      i += 1;
      const num = readUnsignedNumberToken();
      x1 = op === "-" ? num : rNeg(num);
    }
    if (peek() !== ")") return null;
    i += 1;
    if (i !== s.length) return null;
    return { m, x1, y1 };

    function readUnsignedNumberToken(): Rational {
      const start = i;
      const isDigit = (ch: string) => ch >= "0" && ch <= "9";
      if (peek() === ".") {
        i += 1;
        if (!isDigit(peek())) throw new ParseFail("dec");
        while (isDigit(peek())) i += 1;
      } else {
        if (!isDigit(peek())) throw new ParseFail("num");
        while (isDigit(peek())) i += 1;
        if (peek() === ".") {
          i += 1;
          if (!isDigit(peek())) throw new ParseFail("dec");
          while (isDigit(peek())) i += 1;
        }
      }
      let value = decimalToRat(s.slice(start, i));
      if (peek() === "/") {
        i += 1;
        let sign = 1;
        if (peek() === "+") i += 1;
        else if (peek() === "-") {
          sign = -1;
          i += 1;
        }
        const denStart = i;
        if (peek() === ".") {
          i += 1;
          while (isDigit(peek())) i += 1;
        } else {
          if (!isDigit(peek())) throw new ParseFail("den");
          while (isDigit(peek())) i += 1;
          if (peek() === ".") {
            i += 1;
            while (isDigit(peek())) i += 1;
          }
        }
        const den = decimalToRat(s.slice(denStart, i));
        value = rDiv(value, den);
        if (sign < 0) value = rNeg(value);
      }
      return value;
    }

    function readSignedNumber(): Rational {
      let sign = 1;
      if (peek() === "+") i += 1;
      else if (peek() === "-") {
        sign = -1;
        i += 1;
      }
      const num = readUnsignedNumberToken();
      return sign < 0 ? rNeg(num) : num;
    }
  } catch {
    return null;
  }
}

export type EquationLayout = "slope-intercept" | "point-slope" | "standard" | "other";

export function equationLayout(input: string): EquationLayout {
  if (matchPointSlope(input)) return "point-slope";
  const s = sanitizeMath(input);
  const eq = s.indexOf("=");
  if (eq < 0) return "other";
  const left = s.slice(0, eq);
  const right = s.slice(eq + 1);
  if (left === "y" && !right.includes("y") && !right.includes("(x")) return "slope-intercept";
  const leftVars = /[xy]/.test(left);
  const rightVars = /[xy]/.test(right);
  if (leftVars !== rightVars) {
    const constantSide = leftVars ? right : left;
    if (/^[+-]?(?:\d+(?:\.\d+)?|\.\d+|\d+\/[+-]?\d+)$/.test(constantSide)) return "standard";
  }
  return "other";
}

export function linesEquivalent(p: Line, q: Line): boolean {
  const cross = (a: Rational, b: Rational, c: Rational, d: Rational) => rSub(rMul(a, d), rMul(b, c));
  return (
    rIsZero(cross(p.a, p.b, q.a, q.b)) &&
    rIsZero(cross(p.a, p.c, q.a, q.c)) &&
    rIsZero(cross(p.b, p.c, q.b, q.c))
  );
}

export function sameLine(p: Line, q: Line): boolean {
  return linesEquivalent(p, q);
}
