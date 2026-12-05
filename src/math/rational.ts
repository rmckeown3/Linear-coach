export interface Rational {
  n: number;
  d: number;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(a * b) / gcd(a, b);
}

/** Reduced rational. Denominator is always positive. */
export function rat(n: number, d = 1): Rational {
  if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0) {
    throw new Error(`Invalid rational ${n}/${d}`);
  }
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

export function rAdd(a: Rational, b: Rational): Rational {
  return rat(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function rSub(a: Rational, b: Rational): Rational {
  return rat(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function rMul(a: Rational, b: Rational): Rational {
  return rat(a.n * b.n, a.d * b.d);
}

export function rDiv(a: Rational, b: Rational): Rational {
  if (b.n === 0) throw new Error("Division by zero");
  return rat(a.n * b.d, a.d * b.n);
}

export function rNeg(a: Rational): Rational {
  return rat(-a.n, a.d);
}

export function rAbs(a: Rational): Rational {
  return rat(Math.abs(a.n), a.d);
}

export function rEq(a: Rational, b: Rational): boolean {
  return a.n === b.n && a.d === b.d;
}

export function rIsZero(a: Rational): boolean {
  return a.n === 0;
}

export function rIsOne(a: Rational): boolean {
  return a.n === 1 && a.d === 1;
}

export function rSign(a: Rational): number {
  return Math.sign(a.n);
}

export function rCmp(a: Rational, b: Rational): number {
  return a.n * b.d - b.n * a.d;
}

export function rToNumber(a: Rational): number {
  return a.n / a.d;
}

/** Plain inline form: 3, -2, 1/2, -1/2. */
export function rInline(a: Rational): string {
  if (a.d === 1) return String(a.n);
  if (a.n < 0) return `-${Math.abs(a.n)}/${a.d}`;
  return `${a.n}/${a.d}`;
}
