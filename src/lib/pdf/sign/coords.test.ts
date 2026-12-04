import { describe, expect, it } from 'vitest';
import { screenRectToPdf } from './coords';

describe('screenRectToPdf', () => {
  it('converts a 612x792 rotation-0 scale-1 screen rect (100,100,200,50) cleanly', () => {
    expect(
      screenRectToPdf(
        { x: 100, y: 100, width: 200, height: 50 },
        { boxWidth: 612, boxHeight: 792, rotation: 0, scale: 1 }
      )
    ).toEqual({
      x: 100,
      y: 642,
      width: 200,
      height: 50,
      rotate: 0,
    });
  });

  it('handles scale factor and non-zero CropBox origin accurately', () => {
    // Scale 2 -> screen (200, 200, 400, 100) equals points (100, 100, 200, 50)
    // With CropBox offset (20, 30) on 612x792 box -> x = 120, y = 30 + 642 = 672
    expect(
      screenRectToPdf(
        { x: 200, y: 200, width: 400, height: 100 },
        {
          boxX: 20,
          boxY: 30,
          boxWidth: 612,
          boxHeight: 792,
          rotation: 0,
          scale: 2,
        }
      )
    ).toEqual({
      x: 120,
      y: 672,
      width: 200,
      height: 50,
      rotate: 0,
    });
  });

  it('handles page rotations 90, 180, and 270 so drawn images align and stay upright', () => {
    // 600x800 unrotated page; visual rect placed at top-left (dx=20, dy=10, dw=100, dh=40)
    // Rotation 90 (visual size 800x600): visual bottom-left (20, 50) -> x = boxX + 50, y = boxY + 20
    expect(
      screenRectToPdf(
        { x: 20, y: 10, width: 100, height: 40 },
        { boxWidth: 600, boxHeight: 800, rotation: 90, scale: 1 }
      )
    ).toEqual({
      x: 50,
      y: 20,
      width: 100,
      height: 40,
      rotate: 90,
    });

    // Rotation 180 (visual size 600x800): visual bottom-left (20, 50) -> x = 600 - 20 = 580, y = 50
    expect(
      screenRectToPdf(
        { x: 20, y: 10, width: 100, height: 40 },
        { boxWidth: 600, boxHeight: 800, rotation: 180, scale: 1 }
      )
    ).toEqual({
      x: 580,
      y: 50,
      width: 100,
      height: 40,
      rotate: 180,
    });

    // Rotation 270 (visual size 800x600): visual bottom-left (20, 50) -> x = 600 - 50 = 550, y = 800 - 20 = 780
    expect(
      screenRectToPdf(
        { x: 20, y: 10, width: 100, height: 40 },
        { boxWidth: 600, boxHeight: 800, rotation: 270, scale: 1 }
      )
    ).toEqual({
      x: 550,
      y: 780,
      width: 100,
      height: 40,
      rotate: 270,
    });
  });

  it('rejects invalid dimensions or scale', () => {
    expect(() =>
      screenRectToPdf(
        { x: 10, y: 10, width: 0, height: 20 },
        { boxWidth: 600, boxHeight: 800, rotation: 0, scale: 1 }
      )
    ).toThrow();
    expect(() =>
      screenRectToPdf(
        { x: 10, y: 10, width: 20, height: 20 },
        { boxWidth: 600, boxHeight: 800, rotation: 0, scale: 0 }
      )
    ).toThrow();
  });
});
