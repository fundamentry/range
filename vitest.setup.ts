import { expect } from 'vitest';

import { Equatable } from '@fundamentry/trait';

expect.addEqualityTesters([
  function equatables(left: unknown, right: unknown) {
    return Equatable.is(left) || Equatable.is(right)
      ? Equatable.equals<unknown>(left, right)
      : undefined;
  },
]);
