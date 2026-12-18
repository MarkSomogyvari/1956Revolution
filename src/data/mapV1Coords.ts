import { BudapestNodeId, HungaryTrackId } from '../types/game';

export interface PctPoint {
  x: number; // 0..100 percentage of map_v3.jpeg width
  y: number; // 0..100 percentage of map_v3.jpeg height
}

/**
 * Exact percentage coordinates calibrated against assets/map_v3.jpeg (2720x1530, 16:9).
 */
export function getTurnTrackCoord(day: number): PctPoint {
  const clamped = Math.max(1, Math.min(13, day));
  return {
    x: 6.4 + (clamped - 1) * 7.267,
    y: 13.7,
  };
}

export const MAP_V2_NODES: Record<
  BudapestNodeId,
  { circle: PctPoint; trayOffset: { dx: number; dy: number } }
> = {
  szena_square: { circle: { x: 17.0, y: 35.4 }, trayOffset: { dx: 0, dy: -4.2 } },
  buda_castle: { circle: { x: 17.5, y: 52.8 }, trayOffset: { dx: 0, dy: -4.2 } },
  moricz_zsigmond: { circle: { x: 27.4, y: 72.3 }, trayOffset: { dx: 0, dy: 4.4 } },
  parliament: { circle: { x: 33.4, y: 30.8 }, trayOffset: { dx: 0, dy: -4.4 } },
  radio_building: { circle: { x: 31.9, y: 47.4 }, trayOffset: { dx: 0, dy: -4.2 } },
  koztarsasag_sq: { circle: { x: 44.3, y: 44.1 }, trayOffset: { dx: 0, dy: -4.2 } },
  corvin_kilian: { circle: { x: 40.3, y: 60.8 }, trayOffset: { dx: 0, dy: -4.2 } },
  csepel_island: { circle: { x: 41.6, y: 78.2 }, trayOffset: { dx: -5.0, dy: 0 } },
};

export const MAP_V2_TRACKS: Record<HungaryTrackId, PctPoint[]> = {
  northeast_track: [
    { x: 92.8, y: 32.3 }, // 0 Zahony
    { x: 88.8, y: 34.8 }, // 1 Debrecen
    { x: 84.8, y: 37.3 }, // 2 Miskolc
  ],
  east_track: [
    { x: 87.6, y: 57.1 }, // 0 Szolnok
    { x: 84.8, y: 54.4 }, // 1 Kecskemet
    { x: 81.9, y: 51.8 }, // 2 Tokol Airfield
  ],
  west_track: [
    { x: 61.4, y: 49.0 }, // 0 Austrian Border
    { x: 64.6, y: 48.0 }, // 1 Gyor
    { x: 67.9, y: 46.8 }, // 2 Komarom
  ],
  south_track: [
    { x: 70.4, y: 66.8 }, // 0 Pecs
    { x: 71.4, y: 60.4 }, // 1 Szekesfehervar
  ],
};

export function getKremlinAlarmCoord(alarm: number): PctPoint {
  const clamped = Math.max(0, Math.min(10, alarm));
  return {
    x: 3.7 + clamped * 1.61,
    y: 91.1,
  };
}

export function getLegacyCoord(legacy: number): PctPoint {
  const clamped = Math.max(0, Math.min(20, legacy));
  return {
    x: 22.58 + clamped * 1.552,
    y: 91.1,
  };
}

export function getSupplyCoord(supply: number): PctPoint {
  const clamped = Math.max(0, Math.min(5, supply));
  return {
    x: 56.5 + clamped * 1.8,
    y: 91.1,
  };
}
