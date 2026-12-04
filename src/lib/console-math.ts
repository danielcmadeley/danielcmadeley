/**
 * The console's engineering tools. A small expression parser (no eval: the CSP forbids it, and it
 * keeps input from running as code) and a simply supported beam check that shows its working.
 */

const functions: Record<string, (value: number) => number> = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  ln: Math.log,
  log: Math.log10,
  // Engineers think in degrees.
  sin: (deg) => Math.sin((deg * Math.PI) / 180),
  cos: (deg) => Math.cos((deg * Math.PI) / 180),
  tan: (deg) => Math.tan((deg * Math.PI) / 180),
  round: Math.round,
};
export const calcFunctions = Object.keys(functions);

/** Evaluates + - * / ^ %, brackets, pi, e, `ans` and the functions above. Throws on bad input. */
export function evaluate(source: string, vars: Record<string, number> = {}): number {
  const tokens = source.replace(/×/g, '*').replace(/÷/g, '/').match(/\d*\.?\d+(?:e[+-]?\d+)?|[a-z_]+|\*\*|[-+*/^%()]|\S/gi) ?? [];
  let index = 0;
  const peek = () => tokens[index];
  const take = (expected?: string) => {
    const token = tokens[index++];
    if (expected && token !== expected) throw new Error(token ? `expected “${expected}” but found “${token}”` : `expected “${expected}”`);
    return token;
  };

  const primary = (): number => {
    const token = take();
    if (token === undefined) throw new Error('the expression ends too soon');
    if (/^\d*\.?\d/.test(token)) return Number(token);
    if (token === '(') {
      const value = sum();
      take(')');
      return value;
    }
    if (token === '-') return -power();
    if (token === '+') return power();
    const name = token.toLowerCase();
    if (name === 'pi') return Math.PI;
    if (name === 'e') return Math.E;
    if (name in vars) return vars[name];
    if (name in functions) {
      take('(');
      const value = sum();
      take(')');
      return functions[name](value);
    }
    throw new Error(`unknown name “${token}”`);
  };
  const power = (): number => {
    const base = primary();
    if (peek() === '^' || peek() === '**') {
      take();
      return base ** power();
    }
    return base;
  };
  const product = (): number => {
    let value = power();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = take();
      const right = power();
      value = op === '*' ? value * right : op === '/' ? value / right : value % right;
    }
    return value;
  };
  const sum = (): number => {
    let value = product();
    while (peek() === '+' || peek() === '-') value = take() === '+' ? value + product() : value - product();
    return value;
  };

  if (!tokens.length) throw new Error('nothing to calculate');
  const value = sum();
  if (index < tokens.length) throw new Error(`unexpected “${tokens[index]}”`);
  if (!Number.isFinite(value)) throw new Error('the result is not a finite number');
  return value;
}

/** Up to `digits` significant figures, without trailing zeros or float noise. */
export function tidy(value: number, digits = 6) {
  if (value === 0) return '0';
  return String(Number(value.toPrecision(digits)));
}

export type BeamResult = { reaction: number; shear: number; moment: number; working: string[] };

/**
 * Simply supported span under a uniform load, with an optional point load at midspan. Unfactored:
 * the caller's loads go straight through, so the working can be checked line by line.
 */
export function simplySupportedBeam(span: number, udl: number, point = 0): BeamResult {
  if (!(span > 0)) throw new Error('the span must be greater than zero');
  if (udl < 0 || point < 0) throw new Error('loads must not be negative');
  const reaction = (udl * span) / 2 + point / 2;
  const moment = (udl * span ** 2) / 8 + (point * span) / 4;
  const working = [
    `R = wL/2${point ? ' + P/2' : ''} = ${tidy(udl)} × ${tidy(span)} / 2${point ? ` + ${tidy(point)} / 2` : ''} = ${tidy(reaction)} kN`,
    `M = wL²/8${point ? ' + PL/4' : ''} = ${tidy(udl)} × ${tidy(span)}² / 8${point ? ` + ${tidy(point)} × ${tidy(span)} / 4` : ''} = ${tidy(moment)} kNm`,
  ];
  return { reaction, shear: reaction, moment, working };
}
