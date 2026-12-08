import { describe, expect, it } from 'vitest';
import { writtenKey } from './Staff';

describe('writtenKey', () => {
  it('writes bass and guitar an octave above sounding pitch', () => {
    expect(writtenKey({ letter: 'E', acc: 0, octave: 1 })).toBe('e/2'); // bass low E
    expect(writtenKey({ letter: 'E', acc: 0, octave: 2 }, 1)).toBe('e/3'); // guitar low E
    expect(writtenKey({ letter: 'B', acc: -1, octave: 3 }, 0)).toBe('bb/3');
  });
});
