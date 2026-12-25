import {
  type Comparable,
  Equatable,
  type Stringable,
} from '@fundamentry/trait';

import { Range } from '#project/range';

import { RangesByLowerBound } from './RangesByLowerBound.js';

export class RangeSet<T extends Comparable<T> & Stringable>
  implements Equatable, Stringable
{
  readonly #ranges: readonly Range<T>[];

  readonly #byLowerBound: RangesByLowerBound<T>;

  private constructor(ranges: readonly Range<T>[]) {
    this.#ranges = ranges;
    this.#byLowerBound = RangesByLowerBound.over(ranges);
  }

  static from<T extends Comparable<T> & Stringable>(
    ranges: Iterable<Range<T>>
  ): RangeSet<T> {
    const merged: Range<T>[] = [];

    [...ranges]
      .filter(range => !range.isEmpty())
      .sort((a, b) => a.compareTo(b))
      .forEach(range => {
        const last = merged.at(-1);

        if (last?.isConnected(range))
          merged[merged.length - 1] = last.span(range);
        else merged.push(range);
      });

    return new RangeSet(merged);
  }

  static of<T extends Comparable<T> & Stringable>(
    ...ranges: Range<T>[]
  ): RangeSet<T> {
    return RangeSet.from(ranges);
  }

  static empty<T extends Comparable<T> & Stringable>(): RangeSet<T> {
    return new RangeSet([]);
  }

  equals(other: unknown): boolean {
    if (!(other instanceof RangeSet)) return false;

    const ranges = this.normalised().#ranges;
    const others = other.normalised().#ranges;

    return (
      ranges.length === others.length &&
      ranges.every((range, index) => range.equals(others[index]))
    );
  }

  toString(): string {
    return `{${this.#ranges.map(String).join(', ')}}`;
  }

  [Equatable.symbol](other: unknown): boolean {
    return this.equals(other);
  }

  [Symbol.toPrimitive](): string {
    return this.toString();
  }

  contains(value: T): boolean {
    return (
      this.#byLowerBound.floor(Range.singleton(value))?.contains(value) ?? false
    );
  }

  encloses(range: Range<T>): boolean {
    return this.#byLowerBound.floor(range)?.encloses(range) ?? false;
  }

  asRanges(): readonly Range<T>[] {
    return this.#ranges;
  }

  isEmpty(): boolean {
    return this.#ranges.length === 0;
  }

  intersection(other: RangeSet<T>): RangeSet<T> {
    return RangeSet.from(
      this.#ranges.flatMap(range =>
        other.#ranges.flatMap(member => range.intersection(member) ?? [])
      )
    );
  }

  union(other: RangeSet<T>): RangeSet<T> {
    return RangeSet.from([...this.#ranges, ...other.#ranges]);
  }

  difference(other: RangeSet<T>): RangeSet<T> {
    return RangeSet.from(
      other.#ranges.reduce<readonly Range<T>[]>(
        (pieces, removed) => pieces.flatMap(piece => piece.difference(removed)),
        this.#ranges
      )
    );
  }

  span(): Range<T> {
    const first = this.#ranges.at(0);
    const last = this.#ranges.at(-1);

    if (first === undefined || last === undefined)
      throw new RangeError('Cannot compute span of an empty range set.');

    return first.span(last);
  }

  normalised(): RangeSet<T> {
    return RangeSet.from(this.#ranges.map(range => range.normalised()));
  }
}
