import { BridgeId, BridgeState, BudapestNodeId, HungaryTrackId } from '../types/game';

export interface PctPoint {
  x: number; // 0..100 percentage of map_v2.jpeg width
  y: number; // 0..100 percentage of map_v2.jpeg height
}

/**
 * Exact percentage coordinates calibrated against assets/map_v2.jpeg (2720x1530, 16:9).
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

export const MAP_V2_BRIDGES: Record<
  BridgeId,
  {
    center: PctPoint;
    slots: Record<BridgeState, PctPoint>;
  }
> = {
  margaret_bridge: {
    center: { x: 26.5, y: 29.3 },
    slots: {
      open: { x: 24.1, y: 29.8 },
      barricaded: { x: 26.5, y: 29.8 },
      soviet: { x: 28.9, y: 29.8 },
    },
  },
  chain_bridge: {
    center: { x: 25.8, y: 56.9 },
    slots: {
      open: { x: 23.4, y: 57.5 },
      barricaded: { x: 25.8, y: 57.5 },
      soviet: { x: 28.1, y: 57.5 },
    },
  },
  southern_bridges: {
    center: { x: 34.2, y: 70.4 },
    slots: {
      open: { x: 31.6, y: 71.1 },
      barricaded: { x: 34.2, y: 71.1 },
      soviet: { x: 36.7, y: 71.1 },
    },
  },
};

export const MAP_V2_TRACKS: Record<HungaryTrackId, PctPoint[]> = {
  northeast_track: [
    { x: 93.1, y: 32.3 }, // 0 Zahony
    { x: 90.6, y: 36.8 }, // 1 Debrecen
    { x: 85.4, y: 35.1 }, // 2 Miskolc
    { x: 82.3, y: 38.2 }, // 3 Budapest Outskirts
  ],
  east_track: [
    { x: 90.1, y: 43.3 }, // 0 Szolnok
    { x: 86.7, y: 47.4 }, // 1 Kecskemet
    { x: 83.6, y: 52.8 }, // 2 Tokol Airfield
    { x: 78.7, y: 53.7 }, // 3 Budapest Outskirts
  ],
  west_track: [
    { x: 61.6, y: 46.8 }, // 0 Austrian Border
    { x: 67.2, y: 41.7 }, // 1 Gyor
    { x: 69.2, y: 42.1 }, // 2 Komarom
    { x: 71.4, y: 43.5 }, // 3 Budapest Outskirts
  ],
  south_track: [
    { x: 70.5, y: 66.7 }, // 0 Pecs
    { x: 71.4, y: 60.5 }, // 1 Szekesfehervar
    { x: 72.9, y: 53.9 }, // 2 Budapest Outskirts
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
