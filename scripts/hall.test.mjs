import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hall, revisionA, revisionB } from '../src/lib/hall.ts';

test('hall calculations, force diagram and schedule agree between revisions', () => {
  const examples = [
    [20, 5, '11.18', '12.0', '13.4'],
    [24, 5, '13.00', '14.4', '15.6'],
    [16, 5, '9.43', '9.6', '11.3'],
    [28, 5, '14.87', '16.8', '17.8'],
    [24, 4, '12.65', '18.0', '19.0'],
    [24, 6, '13.42', '12.0', '13.4'],
  ];
  for (const [spanM, riseM, rafter, tension, compression] of examples) {
    const model = hall({ spanM, riseM, loadKN: 12 });
    assert.equal(model.rafter.toFixed(2), rafter);
    assert.equal(model.tie.toFixed(1), tension);
    assert.equal(model.compression.toFixed(1), compression);
    assert.equal(model.schedule[2].length, spanM);
    assert.deepEqual(model.forcePolygon[0], model.forcePolygon.at(-1));
    assert.equal(model.reaction * 2, model.loadKN);
  }
  assert.ok(Math.abs(hall(revisionB).tie / hall(revisionA).tie - 1.2) < 1e-12);
});

test('span studies stay symmetric and cannot alter the agreed brief', () => {
  for (let spanM = 16; spanM <= 28; spanM++) {
    const model = hall({ ...revisionA, spanM });
    assert.equal(model.schedule[0].length, model.schedule[1].length);
    assert.equal(model.joints[1][0], spanM / 2);
    assert.equal(model.joints[0][1], model.joints[2][1]);
  }
  for (const value of [NaN, Infinity, 0, -2]) {
    assert.throws(() => hall({ ...revisionA, spanM: value }), RangeError);
    assert.throws(() => hall({ ...revisionA, riseM: value }), RangeError);
  }
  assert.deepEqual(revisionB, { spanM: 24, riseM: 5, loadKN: 12 });
});
