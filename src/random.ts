export interface RandomSource {
  next(): number;
  integer(maxExclusive: number): number;
  pick<T>(values: readonly T[]): T;
}

export function createRandom(seed: number): RandomSource {
  let state = seed >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    integer(maxExclusive: number): number {
      if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
        throw new RangeError("maxExclusive must be a positive integer");
      }
      return Math.floor(next() * maxExclusive);
    },
    pick<T>(values: readonly T[]): T {
      if (values.length === 0) {
        throw new RangeError("cannot pick from an empty collection");
      }
      return values[this.integer(values.length)] as T;
    },
  };
}
