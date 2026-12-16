import rawCards from '../../data/cards.json';
import rawMap from '../../data/map.json';
import rawConfig from '../../data/game_config.json';
import {
  BridgeId,
  BudapestNodeId,
  CardFaction,
  HungaryTrackId,
  RevolutionaryCard,
  SovietCard,
} from '../types/game';

export const CARDS_DATA = {
  revolutionary_deck: rawCards.revolutionary_deck as RevolutionaryCard[],
  soviet_phase1_deck: rawCards.soviet_phase1_deck as SovietCard[],
  soviet_phase2_deck: rawCards.soviet_phase2_deck as SovietCard[],
};

export const MAP_DATA = rawMap;
export const CONFIG_DATA = rawConfig;

export const REV_CARDS_BY_ID: Record<string, RevolutionaryCard> = Object.fromEntries(
  CARDS_DATA.revolutionary_deck.map((c) => [c.id, c])
);

export const SOVIET_CARDS_BY_ID: Record<string, SovietCard> = Object.fromEntries(
  [...CARDS_DATA.soviet_phase1_deck, ...CARDS_DATA.soviet_phase2_deck].map((c) => [c.id, c])
);

export interface Point {
  x: number;
  y: number;
}

/** Coordinates on the 750x500 (3:2) Budapest Tactical Board */
export const BUDAPEST_BOARD_W = 750;
export const BUDAPEST_BOARD_H = 500;

export const BUDAPEST_NODE_COORDS: Record<BudapestNodeId, Point> = {
  szena_square: { x: 145, y: 122 },
  buda_castle: { x: 168, y: 268 },
  moricz_zsigmond: { x: 192, y: 410 },
  parliament: { x: 478, y: 105 },
  radio_building: { x: 500, y: 236 },
  koztarsasag_sq: { x: 638, y: 185 },
  corvin_kilian: { x: 582, y: 342 },
  csepel_island: { x: 515, y: 446 },
};

export const BRIDGE_COORDS: Record<BridgeId, Point> = {
  margaret_bridge: { x: 328, y: 96 },
  chain_bridge: { x: 342, y: 256 },
  southern_bridges: { x: 374, y: 396 },
};

export const SHORT_NODE_NAMES: Record<BudapestNodeId, string> = {
  parliament: 'Parliament',
  radio_building: 'Radio Building',
  koztarsasag_sq: 'Köztársaság Sq.',
  corvin_kilian: 'Corvin / Kilian',
  csepel_island: 'Csepel Island',
  szena_square: 'Széna Square',
  buda_castle: 'Buda Castle',
  moricz_zsigmond: 'Móricz Circus',
};

export const SHORT_BRIDGE_NAMES: Record<BridgeId, string> = {
  margaret_bridge: 'Margaret Br.',
  chain_bridge: 'Chain Bridge',
  southern_bridges: 'Southern Br.',
};

/** Coordinates on the 600x450 (4:3) Hungary Strategic Board */
export const HUNGARY_BOARD_W = 600;
export const HUNGARY_BOARD_H = 450;

export const HUNGARY_CENTER: Point = { x: 285, y: 192 };

/** Each track lists space coordinates from outer border [0] -> outskirts [last] */
export const HUNGARY_TRACK_COORDS: Record<HungaryTrackId, Point[]> = {
  northeast_track: [
    { x: 525, y: 88 }, // Zahony Border
    { x: 486, y: 182 }, // Debrecen
    { x: 412, y: 120 }, // Miskolc
  ],
  east_track: [
    { x: 432, y: 252 }, // Szolnok
    { x: 386, y: 318 }, // Kecskemet
    { x: 318, y: 274 }, // Tokol Airfield
  ],
  west_track: [
    { x: 68, y: 212 }, // Austrian Border
    { x: 148, y: 145 }, // Gyor
    { x: 218, y: 164 }, // Komarom
  ],
  south_track: [
    { x: 212, y: 376 }, // Pecs
    { x: 222, y: 266 }, // Szekesfehervar
  ],
};

export const TRACK_HUB_SPACE_INDEX: Record<HungaryTrackId, number> = {
  northeast_track: 2, // Miskolc
  east_track: 2, // Tokol Airfield
  west_track: 1, // Gyor
  south_track: 0, // Pecs
};

export const FACTION_STYLE: Record<
  CardFaction,
  { color: string; dark: string; lightBg: string; label: string; short: string }
> = {
  Students: {
    color: '#1d3557',
    dark: '#102036',
    lightBg: '#e4ebf3',
    label: 'Students',
    short: 'STU',
  },
  'Street Fighters': {
    color: '#9e2a2b',
    dark: '#691819',
    lightBg: '#f6e4e4',
    label: 'Street Fighters',
    short: 'FGT',
  },
  Workers: {
    color: '#b58300',
    dark: '#7a5700',
    lightBg: '#f7efd6',
    label: 'Workers',
    short: 'WRK',
  },
  Army: {
    color: '#2d6a4f',
    dark: '#1b4332',
    lightBg: '#e2efe9',
    label: 'Army',
    short: 'ARM',
  },
  Friction: {
    color: '#7b2d26',
    dark: '#4b1813',
    lightBg: '#f2e2e0',
    label: 'Friction',
    short: 'FRIC',
  },
};

export const UNIT_META = {
  militia: { label: 'Rebels', color: '#2a9d8f', dark: '#1b6d63', power: 1, shape: 'cube' as const },
  army: { label: 'Reformist Army', color: '#52b788', dark: '#2d6a4f', power: 2, shape: 'cube' as const },
  avh: { label: 'ÁVH Police', color: '#6d4368', dark: '#42253f', power: 1, shape: 'disc' as const },
  soviet: { label: 'Soviet Armor', color: '#b53233', dark: '#6f1a1b', power: 2, shape: 'disc' as const },
} as const;

export function getCardArtPath(cardId: string, faction?: CardFaction): { src: string; isPortrait: boolean } {
  const base = import.meta.env.BASE_URL;
  if (cardId === 'R04') return { src: `${base}art/leaders/maleter.jpg`, isPortrait: true };
  if (cardId === 'R18') return { src: `${base}art/leaders/nagy.jpg`, isPortrait: true };
  if (cardId.startsWith('S') || cardId.startsWith('W')) {
    return { src: `${base}art/cards/soviet.jpg`, isPortrait: false };
  }
  switch (faction) {
    case 'Students':
      return { src: `${base}art/cards/students.jpg`, isPortrait: false };
    case 'Street Fighters':
      return { src: `${base}art/cards/friction.jpg`, isPortrait: false };
    case 'Workers':
      return { src: `${base}art/cards/workers.jpg`, isPortrait: false };
    case 'Army':
      return { src: `${base}art/cards/army.jpg`, isPortrait: false };
    case 'Friction':
    default:
      return { src: `${base}art/cards/friction.jpg`, isPortrait: false };
  }
}
