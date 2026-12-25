import {
  Comparable,
  Discrete,
  Equatable,
  type Stringable,
} from '@fundamentry/trait';

import { BelowValue } from './BelowValue.js';
import { Cut } from './Cut.js';
import { ValueCut } from './ValueCut.js';

export class AboveValue<
  T extends Comparable<T> & Stringable,
> extends ValueCut<T> {
  readonly #value: T;

  constructor(value: T) {
    super();

    this.#value = value;
  }

  static override [Symbol.hasInstance]<T extends Comparable<T> & Stringable>(
    cut: Cut<T>
  ): cut is AboveValue<T> {
    return Function.prototype[Symbol.hasInstance].call(this, cut);
  }

  override value(): T {
    return this.#value;
  }

  override equals(other: unknown): boolean {
    return (
      other instanceof Cut &&
      other instanceof AboveValue &&
      Equatable.equals<unknown>(this.#value, other.value())
    );
  }

  override isBelow(value: T): boolean {
    return this.#value[Comparable.symbol](value) < 0;
  }

  override normalised(): Cut.Bounded<T> {
    const value: T & Partial<Discrete<T>> = this.#value;

    if (!value[Discrete.successor]) return this;

    try {
      return new BelowValue(value[Discrete.successor]());
    } catch (error) {
      if (error instanceof RangeError) return this;

      throw error;
    }
  }
}
