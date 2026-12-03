import { assertFinite, roundTo } from '../shared/number';

export type TileUnit = 'metric' | 'imperial';

export interface TileInput {
  unit: TileUnit;
  floorLength: number;
  floorWidth: number;
  tileLength: number;
  tileWidth: number;
  wastagePct: number;
  tilesPerBox?: number;
}

export interface TileResult {
  floorArea: number;
  tilesWithoutWastage: number;
  tilesNeeded: number;
  boxesNeeded: number | null;
}

export function calculateTiles(input: TileInput): TileResult {
  const {
    unit,
    floorLength,
    floorWidth,
    tileLength,
    tileWidth,
    wastagePct,
    tilesPerBox,
  } = input;

  if (!Number.isFinite(floorLength) || floorLength <= 0) {
    throw new Error('Floor length must be greater than 0.');
  }
  if (!Number.isFinite(floorWidth) || floorWidth <= 0) {
    throw new Error('Floor width must be greater than 0.');
  }
  if (!Number.isFinite(tileLength) || tileLength <= 0) {
    throw new Error('Tile length must be greater than 0.');
  }
  if (!Number.isFinite(tileWidth) || tileWidth <= 0) {
    throw new Error('Tile width must be greater than 0.');
  }
  if (!Number.isFinite(wastagePct) || wastagePct < 0 || wastagePct > 100) {
    throw new Error('Wastage percentage must be between 0% and 100%.');
  }
  if (tilesPerBox !== undefined) {
    if (
      !Number.isFinite(tilesPerBox) ||
      !Number.isInteger(tilesPerBox) ||
      tilesPerBox < 1
    ) {
      throw new Error('Tiles per box must be a whole number of at least 1.');
    }
  }

  const floorAreaRaw = assertFinite(floorLength * floorWidth, 'Floor area');
  const divisor = unit === 'metric' ? 100 : 12;
  const tileAreaRaw = assertFinite(
    (tileLength / divisor) * (tileWidth / divisor),
    'Tile area'
  );
  if (tileAreaRaw <= 0) {
    throw new Error('Tile dimensions are too small.');
  }

  const tilesWithoutWastageRaw = assertFinite(
    floorAreaRaw / tileAreaRaw,
    'Tiles needed'
  );
  const tilesWithWastageRaw = assertFinite(
    tilesWithoutWastageRaw * (1 + wastagePct / 100),
    'Tiles needed'
  );
  const tilesNeeded = assertFinite(
    Math.ceil(tilesWithWastageRaw - 1e-12),
    'Tiles needed'
  );
  const boxesNeeded =
    tilesPerBox !== undefined
      ? assertFinite(Math.ceil(tilesNeeded / tilesPerBox), 'Boxes needed')
      : null;

  return {
    floorArea: roundTo(floorAreaRaw, 2),
    tilesWithoutWastage: roundTo(tilesWithoutWastageRaw, 2),
    tilesNeeded,
    boxesNeeded,
  };
}
