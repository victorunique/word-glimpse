import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { hashCanonicalSeed, sha256Bytes } from '../../../src/domain/prng/sha256';
import { createMulberry32 } from '../../../src/domain/prng/mulberry32';

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

describe('pure TypeScript SHA-256', () => {
  it('matches Node crypto SHA-256 across empty, short, multi-block, and UTF-8 inputs', () => {
    const samples = [
      '',
      'abc',
      'WordGlimpse-GL-01',
      'a'.repeat(55),
      'a'.repeat(56),
      'a'.repeat(64),
      'a'.repeat(130),
      JSON.stringify(['1.0.0', '2026-12-17', 'ireland', 'medium', 'seed-42']),
      'café · /ˈdʌb.lɪn/',
    ];

    for (const input of samples) {
      const encoded = new TextEncoder().encode(input);
      const actual = toHex(sha256Bytes(encoded));
      const expected = createHash('sha256').update(encoded).digest('hex');
      expect(actual).toBe(expected);
    }
  });

  it('derives big-endian uint32 seed from canonical JSON array UTF-8 SHA-256', () => {
    const parts = ['1.0.0', 'ireland', 'medium', 42] as const;
    const digest = createHash('sha256')
      .update(Buffer.from(JSON.stringify(parts), 'utf8'))
      .digest();
    const expectedSeed = digest.readUInt32BE(0);

    expect(hashCanonicalSeed(parts)).toBe(expectedSeed);
    expect(hashCanonicalSeed(['1.0.0', 'ireland', 'hard', 42])).not.toBe(expectedSeed);
  });
});

describe('Mulberry32 deterministic PRNG', () => {
  it('produces identical reproducible sequences for the same seed', () => {
    const a = createMulberry32(0x12345678);
    const b = createMulberry32(0x12345678);
    const seqA = [a.nextUint32(), a.nextUint32(), a.nextUint32(), a.nextUint32()];
    const seqB = [b.nextUint32(), b.nextUint32(), b.nextUint32(), b.nextUint32()];
    expect(seqA).toEqual(seqB);
    expect(seqA).toEqual([455919406, 4042750857, 4036713555, 1004527575]);
  });

  it('bounds nextInt strictly within [0, maxExclusive), hits all values, and handles <= 1', () => {
    const rng = createMulberry32(99);
    expect(rng.nextInt(1)).toBe(0);
    expect(rng.nextInt(0)).toBe(0);
    expect(rng.nextInt(-5)).toBe(0);
    const seen = new Set<number>();
    for (let i = 0; i < 60; i += 1) {
      const n = rng.nextInt(4);
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(4);
      seen.add(n);
    }
    expect(seen).toEqual(new Set([0, 1, 2, 3]));
  });

  it('shuffles deterministically into a known permutation without mutating the input array', () => {
    const source = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const rng1 = createMulberry32(4242);
    const rng2 = createMulberry32(4242);
    const shuffled1 = rng1.shuffle(source);
    const shuffled2 = rng2.shuffle(source);

    expect(source).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
    expect(shuffled1).toEqual(shuffled2);
    expect(shuffled1).toEqual(['G', 'D', 'A', 'H', 'C', 'F', 'B', 'E']);
    expect(rng1.shuffle([])).toEqual([]);
    expect(rng1.shuffle(['ONLY'])).toEqual(['ONLY']);
  });
});
