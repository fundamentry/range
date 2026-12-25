import { describe, expect, expectTypeOf, it } from 'vitest';

import { CodePoint, Integer } from '@fundamentry/scalar';
import { Comparable, Discrete, type Stringable } from '@fundamentry/trait';

import { AboveAll } from './AboveAll.js';
import { AboveValue } from './AboveValue.js';
import { BelowAll } from './BelowAll.js';
import { BelowValue } from './BelowValue.js';
import { type Cut } from './Cut.js';

class TestComparable implements Comparable<TestComparable>, Stringable {
  #value: number;

  constructor(value: number) {
    this.#value = value;
  }

  value() {
    return this.#value;
  }

  [Comparable.symbol](other: TestComparable): number {
    return this.value() - other.value();
  }

  [Symbol.toPrimitive](): string {
    return String(this.#value);
  }
}

describe('AboveValue', () => {
  it('must not be interchangeable with a cut on the other side of a value', () => {
    expectTypeOf<AboveValue<TestComparable>>().not.toExtend<
      BelowValue<TestComparable>
    >();
  });

  describe('[Symbol.hasInstance]', () => {
    it.each([
      ['a below-value cut', new BelowValue(new TestComparable(3)), false],
      ['an above-value cut', new AboveValue(new TestComparable(3)), true],
      ['a below-all cut', new BelowAll<TestComparable>(), false],
      ['an above-all cut', new AboveAll<TestComparable>(), false],
    ])(
      'must tell whether %s is a cut just above a value: %s',
      (_, cut, expected) => {
        expect(cut instanceof AboveValue).toBe(expected);
      }
    );

    it('must narrow a cut to a cut just above a value', () => {
      const cuts: Cut<TestComparable>[] = [
        new AboveValue(new TestComparable(3)),
        new BelowValue(new TestComparable(3)),
      ];

      const narrowed = cuts.filter(cut => cut instanceof AboveValue);

      expectTypeOf(narrowed).toEqualTypeOf<AboveValue<TestComparable>[]>();
      expect(narrowed).toHaveLength(1);
    });
  });

  describe('value', () => {
    it('must return the value the cut is just above', () => {
      const value = new TestComparable(3);

      expect(new AboveValue(value).value()).toBe(value);
    });
  });

  describe('equals', () => {
    it.each([
      [
        'a above-value cut at the same value',
        new AboveValue(Integer.of(3)),
        true,
      ],
      [
        'a above-value cut at another value',
        new AboveValue(Integer.of(4)),
        false,
      ],
      [
        'a below-value cut at the same value',
        new BelowValue(Integer.of(3)),
        false,
      ],
      ['a below-all cut', new BelowAll<Integer>(), false],
      ['an above-all cut', new AboveAll<Integer>(), false],
      [
        'a above-value cut at a value of another type',
        new AboveValue(CodePoint.of(3)),
        false,
      ],
      ['undefined', undefined, false],
      ['a string', '3', false],
      ['a plain object', {}, false],
    ])('must tell whether a cut at 3 equals %s: %s', (_, other, expected) => {
      expect(new AboveValue(Integer.of(3)).equals(other)).toBe(expected);
    });

    it('must not throw for a cut at a value without equality', () => {
      expect(
        new AboveValue(Integer.of(3)).equals(
          new AboveValue(new TestComparable(3))
        )
      ).toBe(false);
    });
  });

  describe('isBelow', () => {
    it.each([
      [2, false],
      [3, false],
      [4, true],
    ])(
      'must tell whether a cut just above 3 is below %d: %s',
      (value, expected) => {
        const cut = new AboveValue(new TestComparable(3));

        expect(cut.isBelow(new TestComparable(value))).toBe(expected);
      }
    );
  });

  describe('normalised', () => {
    it('must become the cut just below the next value', () => {
      expect(new AboveValue(Integer.of(3)).normalised()).toEqual(
        new BelowValue(Integer.of(4))
      );
    });

    it.each([
      ['a continuous value', new AboveValue(new TestComparable(3))],
      ['the last value', new AboveValue(CodePoint.of(0x10ffff))],
    ])('must stay as it is above %s', (_, cut) => {
      expect(cut.normalised()).toBe(cut);
    });

    it('must rethrow an error other than a missing successor', () => {
      const broken = Object.assign(new TestComparable(1), {
        [Discrete.successor]: () => {
          throw new TypeError('Broken successor.');
        },
      });

      expect(() => new AboveValue<TestComparable>(broken).normalised()).toThrow(
        new TypeError('Broken successor.')
      );
    });
  });
});
