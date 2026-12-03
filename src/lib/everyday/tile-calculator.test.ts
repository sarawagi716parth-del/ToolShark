import { describe, expect, it } from 'vitest';
import { calculateTiles } from './tile-calculator';

describe('tile-calculator', () => {
  it('calculates tiles without wastage, tiles needed, and boxes needed in metric', () => {
    const res = calculateTiles({
      unit: 'metric',
      floorLength: 4,
      floorWidth: 5,
      tileLength: 60,
      tileWidth: 60,
      wastagePct: 10,
      tilesPerBox: 4,
    });
    expect(res.floorArea).toBe(20);
    expect(res.tilesWithoutWastage).toBe(55.56);
    expect(res.tilesNeeded).toBe(62);
    expect(res.boxesNeeded).toBe(16);
  });

  it('calculates tiles in imperial and handles zero wastage', () => {
    const res = calculateTiles({
      unit: 'imperial',
      floorLength: 10,
      floorWidth: 10,
      tileLength: 12,
      tileWidth: 12,
      wastagePct: 0,
    });
    expect(res.floorArea).toBe(100);
    expect(res.tilesWithoutWastage).toBe(100);
    expect(res.tilesNeeded).toBe(100);
    expect(res.boxesNeeded).toBeNull();
  });

  it('rejects invalid dimensions, wastage, or box count', () => {
    expect(() =>
      calculateTiles({
        unit: 'metric',
        floorLength: 0,
        floorWidth: 5,
        tileLength: 60,
        tileWidth: 60,
        wastagePct: 10,
      })
    ).toThrow();
    expect(() =>
      calculateTiles({
        unit: 'metric',
        floorLength: 4,
        floorWidth: 5,
        tileLength: 60,
        tileWidth: 60,
        wastagePct: -1,
      })
    ).toThrow();
    expect(() =>
      calculateTiles({
        unit: 'metric',
        floorLength: 4,
        floorWidth: 5,
        tileLength: 60,
        tileWidth: 60,
        wastagePct: 10,
        tilesPerBox: 0,
      })
    ).toThrow();
  });
});
