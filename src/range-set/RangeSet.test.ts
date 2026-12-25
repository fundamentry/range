import { describe, expect, it } from 'vitest';

import { Integer, UnicodeScalarValue } from '@fundamentry/scalar';
import { Comparable, Equatable, type Stringable } from '@fundamentry/trait';

import { Range } from '#project/range';

import { RangeSet } from './RangeSet.js';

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

describe('RangeSet', () => {
  describe('from', () => {
    it('must merge ranges that overlap', () => {
      const rangeSet = RangeSet.from([
        Range.closed(new TestComparable(0), new TestComparable(5)),
        Range.closed(new TestComparable(3), new TestComparable(9)),
      ]);

      expect(rangeSet.asRanges().map(range => range.toString())).toEqual([
        '[0..9]',
      ]);
    });

    it('must merge ranges that touch at a shared boundary', () => {
      const rangeSet = RangeSet.from([
        Range.closed(new TestComparable(3), new TestComparable(5)),
        Range.open(new TestComparable(5), new TestComparable(10)),
      ]);

      expect(rangeSet.asRanges().map(range => range.toString())).toEqual([
        '[3..10)',
      ]);
    });

    it('must keep ranges separate when they meet only at an excluded boundary', () => {
      const rangeSet = RangeSet.from([
        Range.open(new TestComparable(1), new TestComparable(3)),
        Range.open(new TestComparable(3), new TestComparable(6)),
      ]);

      expect(rangeSet.asRanges().map(range => range.toString())).toEqual([
        '(1..3)',
        '(3..6)',
      ]);
    });

    it('must keep disjoint ranges separate and sorted by lower bound, regardless of input order', () => {
      const rangeSet = RangeSet.from([
        Range.closed(new TestComparable(10), new TestComparable(12)),
        Range.closed(new TestComparable(1), new TestComparable(3)),
      ]);

      expect(rangeSet.asRanges().map(range => range.toString())).toEqual([
        '[1..3]',
        '[10..12]',
      ]);
    });

    it('must merge a range that is entirely enclosed by an already-coalesced range', () => {
      const rangeSet = RangeSet.from([
        Range.closed(new TestComparable(1), new TestComparable(10)),
        Range.closed(new TestComparable(3), new TestComparable(5)),
      ]);

      expect(rangeSet.asRanges().map(range => range.toString())).toEqual([
        '[1..10]',
      ]);
    });

    it('must merge duplicate ranges into one', () => {
      const rangeSet = RangeSet.from([
        Range.closed(new TestComparable(1), new TestComparable(5)),
        Range.closed(new TestComparable(1), new TestComparable(5)),
      ]);

      expect(rangeSet.asRanges().map(range => range.toString())).toEqual([
        '[1..5]',
      ]);
    });

    it('must ignore empty ranges', () => {
      const rangeSet = RangeSet.from([
        Range.closedOpen(new TestComparable(4), new TestComparable(4)),
        Range.closed(new TestComparable(1), new TestComparable(2)),
      ]);

      expect(rangeSet.asRanges().map(range => range.toString())).toEqual([
        '[1..2]',
      ]);
    });

    it('must sort a range with a closed lower bound before an open lower bound at the same endpoint', () => {
      const rangeSet = RangeSet.from([
        Range.open(new TestComparable(5), new TestComparable(9)),
        Range.atMost(new TestComparable(1)),
        Range.atLeast(new TestComparable(5)),
      ]);

      expect(rangeSet.asRanges().map(range => range.toString())).toEqual([
        '(-∞..1]',
        '[5..+∞)',
      ]);
    });

    it('must treat two unbounded-below ranges as tied on lower bound and order them by connectivity', () => {
      const rangeSet = RangeSet.from([
        Range.lessThan(new TestComparable(3)),
        Range.atMost(new TestComparable(5)),
      ]);

      expect(rangeSet.asRanges().map(range => range.toString())).toEqual([
        '(-∞..5]',
      ]);
    });

    it('must produce an empty range set from no ranges', () => {
      const rangeSet = RangeSet.from<TestComparable>([]);

      expect(rangeSet.asRanges()).toEqual([]);
    });
  });

  describe('of', () => {
    it('must merge the given ranges like from', () => {
      const rangeSet = RangeSet.of(
        Range.closed(new TestComparable(10), new TestComparable(12)),
        Range.closed(new TestComparable(0), new TestComparable(5)),
        Range.closed(new TestComparable(3), new TestComparable(9))
      );

      expect(rangeSet.asRanges().map(range => range.toString())).toEqual([
        '[0..9]',
        '[10..12]',
      ]);
    });
  });

  describe('empty', () => {
    it('must produce a range set without ranges', () => {
      expect(RangeSet.empty<TestComparable>().asRanges()).toEqual([]);
    });
  });

  describe('toString', () => {
    it('must format an empty range set', () => {
      expect(RangeSet.empty<TestComparable>().toString()).toBe('{}');
    });

    it('must format a range set with its coalesced ranges in interval notation', () => {
      const rangeSet = RangeSet.of(
        Range.closed(new TestComparable(1), new TestComparable(3)),
        Range.closed(new TestComparable(10), new TestComparable(12))
      );

      expect(rangeSet.toString()).toBe('{[1..3], [10..12]}');
    });
  });

  describe('[Symbol.toPrimitive]', () => {
    it('must format a range set in interval notation when coerced to a string', () => {
      const rangeSet = RangeSet.of(
        Range.closed(new TestComparable(1), new TestComparable(3)),
        Range.closed(new TestComparable(10), new TestComparable(12))
      );

      expect(String(rangeSet)).toBe('{[1..3], [10..12]}');
    });
  });

  describe('equals', () => {
    const int = Integer.of;
    const char = UnicodeScalarValue.of;
    const last = char(0x10ffff);

    it.each<[string, RangeSet<Integer>, RangeSet<Integer>]>([
      ['empty sets', RangeSet.empty(), RangeSet.empty()],
      [
        'the same ranges',
        RangeSet.of(Range.closed(int(1), int(3)), Range.atLeast(int(7))),
        RangeSet.of(Range.atLeast(int(7)), Range.closed(int(1), int(3))),
      ],
      [
        'adjacent ranges and their union',
        RangeSet.of(Range.singleton(int(1)), Range.closed(int(2), int(3))),
        RangeSet.of(Range.closed(int(1), int(3))),
      ],
      [
        'different bound types',
        RangeSet.of(Range.closedOpen(int(1), int(2))),
        RangeSet.of(Range.closed(int(1), int(1))),
      ],
      [
        'different unbounded forms',
        RangeSet.of(Range.lessThan(int(1)), Range.greaterThan(int(4))),
        RangeSet.of(Range.atMost(int(0)), Range.atLeast(int(5))),
      ],
      [
        'a range between neighbours and the empty set',
        RangeSet.of(Range.open(int(1), int(2))),
        RangeSet.empty(),
      ],
    ])('must equal for %s', (_, a, b) => {
      expect(a.equals(b)).toBe(true);
      expect(b.equals(a)).toBe(true);
    });

    it.each<[string, RangeSet<Integer>]>([
      ['the empty set', RangeSet.empty()],
      ['a smaller set', RangeSet.of(Range.closed(int(1), int(2)))],
      [
        'a set with a gap',
        RangeSet.of(Range.singleton(int(1)), Range.singleton(int(3))),
      ],
      [
        'a set with a further range',
        RangeSet.of(Range.closed(int(1), int(3)), Range.singleton(int(9))),
      ],
    ])('must not equal %s', (_, other) => {
      const rangeSet = RangeSet.of(Range.closed(int(1), int(3)));

      expect(rangeSet.equals(other)).toBe(false);
      expect(other.equals(rangeSet)).toBe(false);
    });

    it('must compare sets that reach the last value', () => {
      const closed = RangeSet.of(Range.closed(char('b'), last));
      const openClosed = RangeSet.of(Range.openClosed(char('a'), last));
      const beyond = RangeSet.of(Range.greaterThan(last));

      expect(closed.equals(openClosed)).toBe(true);
      expect(closed.equals(beyond)).toBe(false);
      expect(beyond.equals(RangeSet.of(Range.greaterThan(last)))).toBe(true);
    });

    it('must compare the merged ranges of continuous values', () => {
      const zero = new TestComparable(0);
      const one = new TestComparable(1);
      const two = new TestComparable(2);
      const whole = RangeSet.of(Range.closed(zero, two));

      expect(
        whole.equals(
          RangeSet.of(Range.closedOpen(zero, one), Range.closed(one, two))
        )
      ).toBe(true);
      expect(
        whole.equals(RangeSet.of(Range.singleton(zero), Range.closed(one, two)))
      ).toBe(false);
      expect(whole.equals(RangeSet.of(Range.closedOpen(zero, two)))).toBe(
        false
      );
    });

    it.each([
      ['a set of another scalar', RangeSet.of(Range.closed(char(1), char(3)))],
      ['a range', Range.closed(int(1), int(3))],
      ['undefined', undefined],
      ['a string', '{[1..3]}'],
    ])('must not equal %s', (_, other) => {
      expect(RangeSet.of(Range.closed(int(1), int(3))).equals(other)).toBe(
        false
      );
    });
  });

  describe('[Equatable.symbol]', () => {
    it('must delegate to equals', () => {
      const rangeSet = RangeSet.of(Range.singleton(Integer.of(1)));
      const same = RangeSet.of(Range.closedOpen(Integer.of(1), Integer.of(2)));
      const other = RangeSet.of(Range.singleton(Integer.of(2)));

      expect(Equatable.equals(rangeSet, same)).toBe(true);
      expect(Equatable.equals(rangeSet, other)).toBe(false);
      expect(rangeSet).toEqual(same);
      expect(rangeSet).not.toEqual(other);
    });
  });

  describe('contains', () => {
    const rangeSet = RangeSet.of(
      Range.closed(new TestComparable(1), new TestComparable(3)),
      Range.closed(new TestComparable(10), new TestComparable(12))
    );

    it.each([
      [1, true],
      [2, true],
      [3, true],
      [10, true],
      [12, true],
      [0, false],
      [5, false],
      [13, false],
    ])(
      'must return %s for a value contained by any range: %i',
      (n, expected) => {
        expect(rangeSet.contains(new TestComparable(n))).toBe(expected);
      }
    );

    it.each([
      [-100, true],
      [0, false],
      [5, false],
      [7, true],
      [10, false],
      [15, false],
      [20, true],
      [100, true],
    ])('must respect open and unbounded member ranges: %i', (n, expected) => {
      const withOpenBounds = RangeSet.of(
        Range.lessThan(new TestComparable(0)),
        Range.open(new TestComparable(5), new TestComparable(10)),
        Range.atLeast(new TestComparable(20))
      );

      expect(withOpenBounds.contains(new TestComparable(n))).toBe(expected);
    });

    it('must return false for every value in an empty range set', () => {
      expect(
        RangeSet.empty<TestComparable>().contains(new TestComparable(0))
      ).toBe(false);
    });
  });

  describe('encloses', () => {
    const rangeSet = RangeSet.of(
      Range.closed(new TestComparable(1), new TestComparable(3)),
      Range.closed(new TestComparable(10), new TestComparable(12))
    );

    it('must return true when a single member range encloses the given range', () => {
      expect(
        rangeSet.encloses(
          Range.closed(new TestComparable(1), new TestComparable(2))
        )
      ).toBe(true);
    });

    it('must return false when the given range spans a gap between member ranges', () => {
      expect(
        rangeSet.encloses(
          Range.closed(new TestComparable(2), new TestComparable(11))
        )
      ).toBe(false);
    });

    it('must return false when the given range starts before every member range', () => {
      expect(
        rangeSet.encloses(
          Range.closed(new TestComparable(0), new TestComparable(2))
        )
      ).toBe(false);
    });

    it('must respect open and unbounded member ranges', () => {
      const withOpenBounds = RangeSet.of(
        Range.open(new TestComparable(5), new TestComparable(10)),
        Range.atLeast(new TestComparable(20))
      );

      expect(
        withOpenBounds.encloses(
          Range.open(new TestComparable(5), new TestComparable(10))
        )
      ).toBe(true);
      expect(
        withOpenBounds.encloses(
          Range.closed(new TestComparable(5), new TestComparable(10))
        )
      ).toBe(false);
      expect(
        withOpenBounds.encloses(Range.greaterThan(new TestComparable(30)))
      ).toBe(true);
    });

    it('must return false when no member range encloses the given range', () => {
      expect(
        RangeSet.empty<TestComparable>().encloses(
          Range.closed(new TestComparable(1), new TestComparable(2))
        )
      ).toBe(false);
    });
  });

  describe('asRanges', () => {
    it('must return the coalesced ranges in ascending order', () => {
      const rangeSet = RangeSet.of(
        Range.closed(new TestComparable(10), new TestComparable(12)),
        Range.closed(new TestComparable(1), new TestComparable(3))
      );

      expect(rangeSet.asRanges().map(range => range.toString())).toEqual([
        '[1..3]',
        '[10..12]',
      ]);
    });
  });

  describe('isEmpty', () => {
    it('must return false for a range set with members', () => {
      expect(
        RangeSet.of(
          Range.closed(new TestComparable(1), new TestComparable(3))
        ).isEmpty()
      ).toBe(false);
    });

    it('must return true for a range set with no members', () => {
      expect(RangeSet.empty<TestComparable>().isEmpty()).toBe(true);
    });
  });

  describe('intersection', () => {
    const format = (rangeSet: RangeSet<TestComparable>) =>
      rangeSet.asRanges().map(range => range.toString());

    it('must keep the values contained by both range sets', () => {
      const a = RangeSet.of(
        Range.closed(new TestComparable(0), new TestComparable(5)),
        Range.closed(new TestComparable(10), new TestComparable(15))
      );
      const b = RangeSet.of(
        Range.closed(new TestComparable(3), new TestComparable(12))
      );

      expect(format(a.intersection(b))).toEqual(['[3..5]', '[10..12]']);
    });

    it('must intersect every pair of overlapping member ranges', () => {
      const a = RangeSet.of(
        Range.closed(new TestComparable(0), new TestComparable(4)),
        Range.closed(new TestComparable(6), new TestComparable(10))
      );
      const b = RangeSet.of(
        Range.closed(new TestComparable(2), new TestComparable(7)),
        Range.closed(new TestComparable(9), new TestComparable(12))
      );

      expect(format(a.intersection(b))).toEqual([
        '[2..4]',
        '[6..7]',
        '[9..10]',
      ]);
    });

    it('must give the same result regardless of operand order', () => {
      const a = RangeSet.of(
        Range.closed(new TestComparable(0), new TestComparable(4)),
        Range.open(new TestComparable(6), new TestComparable(10))
      );
      const b = RangeSet.of(
        Range.closedOpen(new TestComparable(2), new TestComparable(7)),
        Range.atLeast(new TestComparable(9))
      );

      expect(format(a.intersection(b))).toEqual(format(b.intersection(a)));
    });

    it('must preserve open and closed bounds from either operand', () => {
      const a = RangeSet.of(
        Range.open(new TestComparable(0), new TestComparable(10))
      );
      const b = RangeSet.of(
        Range.closed(new TestComparable(0), new TestComparable(3)),
        Range.closed(new TestComparable(7), new TestComparable(10))
      );

      expect(format(a.intersection(b))).toEqual(['(0..3]', '[7..10)']);
    });

    it('must produce an empty range set for disjoint range sets', () => {
      const a = RangeSet.of(
        Range.closed(new TestComparable(0), new TestComparable(3))
      );
      const b = RangeSet.of(
        Range.closed(new TestComparable(5), new TestComparable(8))
      );

      expect(a.intersection(b).isEmpty()).toBe(true);
    });

    it('must produce an empty range set when ranges touch only at an open bound', () => {
      const a = RangeSet.of(
        Range.closedOpen(new TestComparable(1), new TestComparable(3))
      );
      const b = RangeSet.of(
        Range.closed(new TestComparable(3), new TestComparable(5))
      );

      expect(a.intersection(b).isEmpty()).toBe(true);
    });

    it('must produce a singleton when ranges touch at a closed bound', () => {
      const a = RangeSet.of(
        Range.closed(new TestComparable(1), new TestComparable(3))
      );
      const b = RangeSet.of(
        Range.closed(new TestComparable(3), new TestComparable(5))
      );

      expect(format(a.intersection(b))).toEqual(['[3..3]']);
    });

    it('must keep singletons contained by the other range set', () => {
      const a = RangeSet.of(
        Range.singleton(new TestComparable(2)),
        Range.singleton(new TestComparable(8))
      );
      const b = RangeSet.of(
        Range.closed(new TestComparable(0), new TestComparable(5))
      );

      expect(format(a.intersection(b))).toEqual(['[2..2]']);
    });

    it('must bound unbounded ranges by the other range set', () => {
      const a = RangeSet.of(
        Range.lessThan(new TestComparable(0)),
        Range.greaterThan(new TestComparable(10))
      );
      const b = RangeSet.of(Range.atLeast(new TestComparable(-5)));

      expect(format(a.intersection(b))).toEqual(['[-5..0)', '(10..+∞)']);
    });

    it('must return the other range set when intersecting with all values', () => {
      const a = RangeSet.of(Range.all<TestComparable>());
      const b = RangeSet.of(
        Range.closed(new TestComparable(1), new TestComparable(3)),
        Range.open(new TestComparable(5), new TestComparable(8))
      );

      expect(format(a.intersection(b))).toEqual(['[1..3]', '(5..8)']);
    });

    it('must produce an empty range set when either operand is empty', () => {
      const a = RangeSet.of(
        Range.closed(new TestComparable(1), new TestComparable(3))
      );
      const empty = RangeSet.empty<TestComparable>();

      expect(a.intersection(empty).isEmpty()).toBe(true);
      expect(empty.intersection(a).isEmpty()).toBe(true);
    });
  });

  describe('union', () => {
    const format = (rangeSet: RangeSet<TestComparable>) =>
      rangeSet.asRanges().map(range => range.toString());

    it('must keep the values contained by either range set, merged and sorted', () => {
      const a = RangeSet.of(
        Range.closed(new TestComparable(0), new TestComparable(3)),
        Range.closed(new TestComparable(10), new TestComparable(12))
      );
      const b = RangeSet.of(
        Range.closed(new TestComparable(2), new TestComparable(5)),
        Range.closed(new TestComparable(20), new TestComparable(22))
      );

      expect(format(a.union(b))).toEqual(['[0..5]', '[10..12]', '[20..22]']);
    });

    it('must merge ranges that touch at a bound included by either side', () => {
      const a = RangeSet.of(
        Range.closedOpen(new TestComparable(0), new TestComparable(3))
      );
      const b = RangeSet.of(
        Range.closed(new TestComparable(3), new TestComparable(5))
      );

      expect(format(a.union(b))).toEqual(['[0..5]']);
    });

    it('must keep ranges apart that touch only at a bound excluded by both', () => {
      const a = RangeSet.of(
        Range.closedOpen(new TestComparable(0), new TestComparable(3))
      );
      const b = RangeSet.of(
        Range.openClosed(new TestComparable(3), new TestComparable(5))
      );

      expect(format(a.union(b))).toEqual(['[0..3)', '(3..5]']);
    });

    it('must give the same result regardless of operand order', () => {
      const a = RangeSet.of(
        Range.lessThan(new TestComparable(0)),
        Range.singleton(new TestComparable(4))
      );
      const b = RangeSet.of(
        Range.open(new TestComparable(2), new TestComparable(4))
      );

      expect(format(a.union(b))).toEqual(format(b.union(a)));
    });

    it('must return the other range set when either operand is empty', () => {
      const a = RangeSet.of(
        Range.closed(new TestComparable(1), new TestComparable(3))
      );
      const empty = RangeSet.empty<TestComparable>();

      expect(format(a.union(empty))).toEqual(['[1..3]']);
      expect(format(empty.union(a))).toEqual(['[1..3]']);
    });
  });

  describe('difference', () => {
    const format = (rangeSet: RangeSet<TestComparable>) =>
      rangeSet.asRanges().map(range => range.toString());

    it('must keep the values contained by the first range set but not the second', () => {
      const a = RangeSet.of(
        Range.closed(new TestComparable(0), new TestComparable(10)),
        Range.closed(new TestComparable(20), new TestComparable(30))
      );
      const b = RangeSet.of(
        Range.closed(new TestComparable(5), new TestComparable(25))
      );

      expect(format(a.difference(b))).toEqual(['[0..5)', '(25..30]']);
    });

    it('must punch several holes into a single range', () => {
      const a = RangeSet.of(
        Range.closed(new TestComparable(0), new TestComparable(10))
      );
      const b = RangeSet.of(
        Range.singleton(new TestComparable(2)),
        Range.open(new TestComparable(4), new TestComparable(6)),
        Range.atLeast(new TestComparable(9))
      );

      expect(format(a.difference(b))).toEqual(['[0..2)', '(2..4]', '[6..9)']);
    });

    it('must remove ranges from unbounded ranges', () => {
      const a = RangeSet.of(Range.all<TestComparable>());
      const b = RangeSet.of(
        Range.closed(new TestComparable(0), new TestComparable(3))
      );

      expect(format(a.difference(b))).toEqual(['(-∞..0)', '(3..+∞)']);
    });

    it('must return the first range set when the range sets are disjoint', () => {
      const a = RangeSet.of(
        Range.closedOpen(new TestComparable(0), new TestComparable(3))
      );
      const b = RangeSet.of(
        Range.closed(new TestComparable(3), new TestComparable(5))
      );

      expect(format(a.difference(b))).toEqual(['[0..3)']);
    });

    it('must produce an empty range set when the second range set encloses the first', () => {
      const a = RangeSet.of(
        Range.closed(new TestComparable(1), new TestComparable(3)),
        Range.singleton(new TestComparable(7))
      );
      const b = RangeSet.of(
        Range.closed(new TestComparable(0), new TestComparable(10))
      );

      expect(a.difference(b).isEmpty()).toBe(true);
      expect(a.difference(a).isEmpty()).toBe(true);
    });

    it('must handle empty operands', () => {
      const a = RangeSet.of(
        Range.closed(new TestComparable(1), new TestComparable(3))
      );
      const empty = RangeSet.empty<TestComparable>();

      expect(format(a.difference(empty))).toEqual(['[1..3]']);
      expect(empty.difference(a).isEmpty()).toBe(true);
    });
  });

  describe('span', () => {
    it('must return the minimal range enclosing every member range', () => {
      const rangeSet = RangeSet.of(
        Range.closed(new TestComparable(1), new TestComparable(3)),
        Range.closed(new TestComparable(10), new TestComparable(12))
      );

      expect(rangeSet.span().toString()).toBe('[1..12]');
    });

    it('must return the sole range for a range set with a single member', () => {
      const rangeSet = RangeSet.of(
        Range.closed(new TestComparable(1), new TestComparable(3))
      );

      expect(rangeSet.span().toString()).toBe('[1..3]');
    });

    it('must span from the first to the last member for more than two members', () => {
      const rangeSet = RangeSet.of(
        Range.closed(new TestComparable(20), new TestComparable(25)),
        Range.closed(new TestComparable(1), new TestComparable(3)),
        Range.closed(new TestComparable(10), new TestComparable(12))
      );

      expect(rangeSet.span().toString()).toBe('[1..25]');
    });

    it('must throw for an empty range set', () => {
      expect(() => RangeSet.empty<TestComparable>().span()).toThrow(
        new RangeError('Cannot compute span of an empty range set.')
      );
    });
  });

  describe('normalised', () => {
    it('must merge discrete ranges with no value between them', () => {
      const rangeSet = RangeSet.of(
        Range.singleton(Integer.of(1)),
        Range.closed(Integer.of(2), Integer.of(3))
      );

      expect(rangeSet.normalised().toString()).toBe('{[1..4)}');
    });

    it('must drop discrete ranges that hold no value', () => {
      const rangeSet = RangeSet.of(Range.open(Integer.of(1), Integer.of(2)));

      expect(rangeSet.normalised().isEmpty()).toBe(true);
    });

    it('must keep the ranges of continuous values', () => {
      const rangeSet = RangeSet.of(
        Range.singleton(new TestComparable(1)),
        Range.openClosed(new TestComparable(2), new TestComparable(3))
      );

      expect(rangeSet.normalised().toString()).toBe('{[1..1], (2..3]}');
    });
  });
});
