import { describe, expect, it } from 'vitest';

import { Integer } from '@fundamentry/scalar';

import { Range } from '#project/range';

import { RangesByLowerBound } from './RangesByLowerBound.js';

describe('RangesByLowerBound', () => {
  describe('floor', () => {
    const byLowerBound = RangesByLowerBound.over([
      Range.lessThan(Integer.of(0)),
      Range.closed(Integer.of(10), Integer.of(20)),
      Range.open(Integer.of(30), Integer.of(40)),
      Range.atLeast(Integer.of(50)),
    ]);

    it.each([
      [Range.all<Integer>(), '(-∞..0)'],
      [Range.singleton(Integer.of(-5)), '(-∞..0)'],
      [Range.singleton(Integer.of(5)), '(-∞..0)'],
      [Range.singleton(Integer.of(10)), '[10..20]'],
      [Range.closedOpen(Integer.of(15), Integer.of(35)), '[10..20]'],
      [Range.singleton(Integer.of(30)), '[10..20]'],
      [Range.openClosed(Integer.of(30), Integer.of(35)), '(30..40)'],
      [Range.singleton(Integer.of(45)), '(30..40)'],
      [Range.atLeast(Integer.of(50)), '[50..+∞)'],
      [Range.singleton(Integer.of(1000)), '[50..+∞)'],
    ])(
      'must return the last range beginning at or below %s: %s',
      (range, expected) => {
        expect(String(byLowerBound.floor(range))).toBe(expected);
      }
    );

    it('must return undefined when every range begins above the given range', () => {
      const bounded = RangesByLowerBound.over([
        Range.closed(Integer.of(10), Integer.of(20)),
      ]);

      expect(bounded.floor(Range.singleton(Integer.of(5)))).toBeUndefined();
    });

    it.each([
      [-1, 'undefined'],
      [0, '[0..5]'],
      [9, '[0..5]'],
      [10, '[10..15]'],
      [19, '[10..15]'],
      [20, '[20..25]'],
      [29, '[20..25]'],
      [30, '[30..35]'],
      [39, '[30..35]'],
      [40, '[40..45]'],
      [49, '[40..45]'],
      [50, '[50..55]'],
      [59, '[50..55]'],
      [60, '[60..65]'],
      [100, '[60..65]'],
    ])(
      'must find the range beginning at or below %i among an odd number of ranges: %s',
      (n, expected) => {
        const odd = RangesByLowerBound.over([
          Range.closed(Integer.of(0), Integer.of(5)),
          Range.closed(Integer.of(10), Integer.of(15)),
          Range.closed(Integer.of(20), Integer.of(25)),
          Range.closed(Integer.of(30), Integer.of(35)),
          Range.closed(Integer.of(40), Integer.of(45)),
          Range.closed(Integer.of(50), Integer.of(55)),
          Range.closed(Integer.of(60), Integer.of(65)),
        ]);

        expect(String(odd.floor(Range.singleton(Integer.of(n))))).toBe(
          expected
        );
      }
    );

    it('must return undefined for no ranges', () => {
      expect(
        RangesByLowerBound.over<Integer>([]).floor(Range.all())
      ).toBeUndefined();
    });
  });
});
