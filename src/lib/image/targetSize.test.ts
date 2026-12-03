import { describe, expect, it } from 'vitest';
import { findTargetSizeParams, isAlreadyUnderTarget } from './targetSize';

describe('targetSize', () => {
  it('picks the highest passing quality at scale 1.0', async () => {
    // At scale 1.0: size = 100_000 * quality
    const encode = async (quality: number, scale: number) =>
      Math.round(100_000 * quality * scale * scale);

    const res = await findTargetSizeParams({
      targetKB: 50,
      width: 1000,
      height: 800,
      encode,
    });

    expect(res.scale).toBe(1.0);
    expect(res.bytes).toBeLessThanOrEqual(50_000);
    expect(res.quality).toBeGreaterThan(0.49);
    expect(res.quality).toBeLessThanOrEqual(0.5);
  });

  it('returns max quality immediately if 0.95 already fits', async () => {
    const encode = async (quality: number, scale: number) =>
      Math.round(20_000 * quality * scale);

    const res = await findTargetSizeParams({
      targetKB: 50,
      width: 800,
      height: 600,
      encode,
    });

    expect(res.quality).toBe(0.95);
    expect(res.scale).toBe(1.0);
    expect(res.bytes).toBeLessThanOrEqual(50_000);
  });

  it('scales down when quality 0.05 exceeds the target', async () => {
    // At scale=1, q=0.05 gives 80_000 (> 50_000); scaling down succeeds
    const encode = async (quality: number, scale: number) =>
      Math.round((70_000 + 500_000 * quality) * scale * scale);

    const res = await findTargetSizeParams({
      targetKB: 50,
      width: 2000,
      height: 1500,
      encode,
    });

    expect(res.scale).toBeLessThan(1.0);
    expect(res.bytes).toBeLessThanOrEqual(50_000);
    expect(Math.min(2000 * res.scale, 1500 * res.scale)).toBeGreaterThanOrEqual(50);
  });

  it('throws a clear error when target cannot be reached above 50px shorter side', async () => {
    // Always returns 100_000 bytes regardless of scale/quality
    const encode = async () => 100_000;

    await expect(
      findTargetSizeParams({
        targetKB: 20,
        width: 400,
        height: 400,
        encode,
      })
    ).rejects.toThrow("Couldn't get this image under 20 KB. Try a larger target.");
  });

  it('checks whether original is already under target in requested format', () => {
    expect(isAlreadyUnderTarget(40_000, 'image/jpeg', 'image/jpeg', 50)).toBe(true);
    expect(isAlreadyUnderTarget(50_000, 'image/jpeg', 'image/jpeg', 50)).toBe(true);
    expect(isAlreadyUnderTarget(50_001, 'image/jpeg', 'image/jpeg', 50)).toBe(false);
    expect(isAlreadyUnderTarget(40_000, 'image/png', 'image/jpeg', 50)).toBe(false);
  });
});
