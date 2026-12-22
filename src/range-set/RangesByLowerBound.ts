import { type Comparable, type Stringable } from '@fundamentry/trait';

import { type Range } from '#project/range';

export class RangesByLowerBound<T extends Comparable<T> & Stringable> {
  readonly #ranges: readonly Range<T>[];

  private constructor(ranges: readonly Range<T>[]) {
    this.#ranges = ranges;
  }

  static over<T extends Comparable<T> & Stringable>(
    ranges: readonly Range<T>[]
  ): RangesByLowerBound<T> {
    return new RangesByLowerBound(ranges);
  }

  floor(range: Range<T>): Range<T> | undefined {
    let low = 0;
    let high = this.#ranges.length;

    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      const member = this.#ranges[middle];

      if (member && member.lower().compareTo(range.lower()) <= 0)
        low = middle + 1;
      else high = middle;
    }

    return this.#ranges[low - 1];
  }
}
