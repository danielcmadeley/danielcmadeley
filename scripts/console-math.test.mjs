import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, simplySupportedBeam, tidy } from '../src/lib/console-math.ts';

test('calc follows precedence, brackets, powers and degrees', () => {
  assert.equal(evaluate('5 * 6^2 / 8'), 22.5);
  assert.equal(evaluate('-2^2'), -4);
  assert.equal(evaluate('2^3^2'), 512);
  assert.equal(evaluate('(1 + 2) × 3'), 9);
  assert.equal(tidy(evaluate('sin(30)')), '0.5');
  assert.equal(evaluate('ans * 2', { ans: 4 }), 8);
  assert.equal(evaluate('1.2e3 + 1'), 1201);
});

test('calc refuses anything that is not arithmetic', () => {
  for (const bad of ['alert(1)', '2 +', '(1', '1 / 0', 'constructor', '']) assert.throws(() => evaluate(bad));
});

test('beam shows checkable working', () => {
  const beam = simplySupportedBeam(6, 5, 10);
  assert.equal(beam.reaction, 20);
  assert.equal(beam.moment, 37.5);
  assert.match(beam.working[1], /= 37\.5 kNm$/);
  assert.throws(() => simplySupportedBeam(0, 5));
});
