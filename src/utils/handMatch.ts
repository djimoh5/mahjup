import { handData } from '../data/hands';
import { TILE_IDS, type HandPhotoReading } from '../../model/hand-photo.model';

/**
 * The tiles behind each hand on the card, keyed by category and hand, `|s2` for the second version.
 *
 * Tiles are written `count*tile`, or as a plain run of single tiles (`2468a`, `2026a`, `NEWS`). Only a
 * `count*tile` group of three or more can use jokers.
 * - a, b, c: three different suits, in any order. p: any suit.
 * - x, y, or x+1: a number, taken from the values listed for x and y.
 * - Da: the dragon matching suit a. 0: the white dragon. v: any one wind.
 */
interface Pattern {
  p: string;
  x?: number[];
  y?: number[];
}

const ANY = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const ODD = [1, 3, 5, 7, 9];
const EVEN = [2, 4, 6, 8];
const upTo = (last: number) => ANY.filter(n => n <= last);

export const HAND_PATTERNS: Record<string, string | Pattern> = {
  '2026|222 000 2222 6666': '3*2a 3*0 4*2b 4*6b',
  '2026|2026 DDD 2222 DDD': { p: '2026a 3*Da 4*xb 3*Db', x: [2, 6] },
  '2026|FFF 2026 222 6666': '3*F 2026a 3*2b 4*6c',
  '2026|22 00 222 666 NEWS': '2*2a 2*0 3*2b 3*6b NEWS',

  '2468|222 444 6666 8888': '3*2a 3*4a 4*6a 4*8a',
  '2468|222 444 6666 8888|s2': '3*2a 3*4a 4*6b 4*8b',
  '2468|FF 2222 44 66 8888': '2*F 4*2a 2*4b 2*6b 4*8a',
  '2468|EE 22 444 666 88 WW': '2*E 2*2a 3*4a 3*6a 2*8a 2*W',
  '2468|2222 DDD 8888 DDD': '4*2a 3*Da 4*8b 3*Db',
  '2468|FFF 22 44 666 8888': '3*F 2*2a 2*4a 3*6a 4*8a',
  '2468|2468 2222 D 2222 D': { p: '2468a 4*xb 1*Db 4*xc 1*Dc', x: EVEN },
  '2468|FFF 2468 FFF 2222': { p: '3*F 2468a 3*F 4*xb', x: EVEN },
  '2468|FF 246 888 246 888': '2*F 246a 3*8a 246b 3*8b',

  'ANY LIKE NUMBERS|1111 FFFFFF 1111': { p: '4*xa 6*F 4*xb', x: ANY },
  'ANY LIKE NUMBERS|1111 D 111 D 1111 D': { p: '4*xa 1*Da 3*xb 1*Db 4*xc 1*Dc', x: ANY },
  'ANY LIKE NUMBERS|FF 1111 11 1111 DD': { p: '2*F 4*xa 2*xb 4*xc 2*Dp', x: ANY },

  'QUINTS|11111 1111 11111': { p: '5*xa 4*xb 5*xc', x: ANY },
  'QUINTS|FF 11111 22 33333': { p: '2*F 5*xa 2*x+1a 5*x+2a', x: upTo(7) },
  'QUINTS|11111 44444 DDDD': { p: '5*xa 5*ya 4*Db', x: ANY, y: ANY },

  'CONSECUTIVE RUN|11 222 33 444 5555': '2*1a 3*2a 2*3a 3*4a 4*5a',
  'CONSECUTIVE RUN|11 222 33 444 5555|s2': '2*5a 3*6a 2*7a 3*8a 4*9a',
  'CONSECUTIVE RUN|FFF 1111 234 5555': { p: '3*F 4*xa 1*x+1a 1*x+2a 1*x+3a 4*x+4a', x: upTo(5) },
  'CONSECUTIVE RUN|FFF 1111 234 5555|s2': { p: '3*F 4*xa 1*x+1b 1*x+2b 1*x+3b 4*x+4a', x: upTo(5) },
  'CONSECUTIVE RUN|11 22 111 222 3333': { p: '2*xa 2*x+1a 3*xb 3*x+1b 4*x+2c', x: upTo(7) },
  'CONSECUTIVE RUN|111 222 3333 4444': { p: '3*xa 3*x+1a 4*x+2a 4*x+3a', x: upTo(6) },
  'CONSECUTIVE RUN|111 222 3333 4444|s2': { p: '3*xa 3*x+1a 4*x+2b 4*x+3b', x: upTo(6) },
  'CONSECUTIVE RUN|FFF 11 22 333 DDDD': { p: '3*F 2*xa 2*x+1a 3*x+2a 4*Da', x: upTo(7) },
  'CONSECUTIVE RUN|FFF 11 22 333 DDDD|s2': { p: '3*F 2*xa 2*x+1b 3*x+2a 4*Db', x: upTo(7) },
  'CONSECUTIVE RUN|1111 FFFFFF 2222': { p: '4*xa 6*F 4*x+1a', x: upTo(8) },
  'CONSECUTIVE RUN|FF 1111 2222 3333': { p: '2*F 4*xa 4*x+1a 4*x+2a', x: upTo(7) },
  'CONSECUTIVE RUN|FF 1111 2222 3333|s2': { p: '2*F 4*xa 4*x+1b 4*x+2c', x: upTo(7) },
  'CONSECUTIVE RUN|1 22 333 1 22 333 44': { p: '1*xa 2*x+1a 3*x+2a 1*xb 2*x+1b 3*x+2b 2*x+3c', x: upTo(6) },

  '13579|11 333 55 777 9999': '2*1a 3*3a 2*5a 3*7a 4*9a',
  '13579|11 333 55 777 9999|s2': '2*1a 3*3a 2*5b 3*7b 4*9c',
  '13579|111 333 3333 5555': '3*1a 3*3a 4*3b 4*5b',
  '13579|111 333 3333 5555|s2': '3*5a 3*7a 4*7b 4*9b',
  '13579|NN 1111 33 5555 SS': '2*N 4*1a 2*3a 4*5a 2*S',
  '13579|NN 1111 33 5555 SS|s2': '2*N 4*5a 2*7a 4*9a 2*S',
  '13579|113579 1111 1111': { p: '13579a 1*xa 4*xb 4*xc', x: ODD },
  '13579|FFF 11 33 555 DDDD': '3*F 2*1a 2*3a 3*5a 4*Da',
  '13579|FFF 11 33 555 DDDD|s2': '3*F 2*5a 2*7a 3*9a 4*Da',
  '13579|11 33 111 333 5555': '2*1a 2*3a 3*1b 3*3b 4*5c',
  '13579|11 33 111 333 5555|s2': '2*5a 2*7a 3*5b 3*7b 4*9c',
  '13579|1111 33 55 77 9999': '4*1a 2*3a 2*5a 2*7a 4*9a',
  '13579|1111 33 55 77 9999|s2': '4*1a 2*3b 2*5b 2*7b 4*9a',
  '13579|FF 11 33 55 111 111': '2*F 2*1a 2*3a 2*5a 3*1b 3*1c',
  '13579|FF 11 33 55 111 111|s2': '2*F 2*5a 2*7a 2*9a 3*5b 3*5c',
  '13579|FF 135 777 999 DDD': '2*F 135a 3*7a 3*9a 3*Db',

  'WINDS - DRAGONS|NNNN EEE WWW SSSS': '4*N 3*E 3*W 4*S',
  'WINDS - DRAGONS|NNNN EEE WWW SSSS|s2': '3*N 4*E 4*W 3*S',
  'WINDS - DRAGONS|1234 DDD DDD DDDD': { p: '1*xp 1*x+1p 1*x+2p 1*x+3p 3*Da 3*Db 4*Dc', x: upTo(6) },
  'WINDS - DRAGONS|NNN 1111 1111 SSS': { p: '3*N 4*xa 4*xb 3*S', x: ODD },
  'WINDS - DRAGONS|EEE 2222 2222 WWW': { p: '3*E 4*xa 4*xb 3*W', x: EVEN },
  'WINDS - DRAGONS|FFF NNNN FFF DDDD': '3*F 4*v 3*F 4*Da',
  'WINDS - DRAGONS|1 N 2 EE 3 WWW 4 SSSS': '1234a 1*N 2*E 3*W 4*S',
  'WINDS - DRAGONS|FF NNNN SSSS DD DD': '2*F 4*N 4*S 2*Da 2*Db',
  'WINDS - DRAGONS|FF NNNN SSSS DD DD|s2': '2*F 4*E 4*W 2*Da 2*Db',
  'WINDS - DRAGONS|NN EEE 2026 WWW SS': '2*N 3*E 2026a 3*W 2*S',

  '369|333 666 6666 9999': '3*3a 3*6a 4*6b 4*9b',
  '369|333 666 6666 9999|s2': '3*3a 3*6a 4*6b 4*9c',
  '369|33 66 333 666 9999': '2*3a 2*6a 3*3b 3*6b 4*9c',
  '369|FFF 33 666 99 DDDD': '3*F 2*3a 3*6a 2*9a 4*Da',
  '369|FFF 33 666 99 DDDD|s2': '3*F 2*3a 3*6a 2*9a 4*Db',
  '369|33 66 666 999 NEWS': '2*3a 2*6a 3*6b 3*9b NEWS',
  '369|FF 3369 3333 3333': { p: '2*F 369a 1*xa 4*xb 4*xc', x: [3, 6, 9] },
  '369|FF 333 666 999 369': '2*F 3*3a 3*6a 3*9a 369b',

  'SINGLES AND PAIRS|NN EE WW SS 1D 1D 1D': { p: '2*N 2*E 2*W 2*S 1*xa 1*Da 1*xb 1*Db 1*xc 1*Dc', x: ANY },
  'SINGLES AND PAIRS|2 4 66 88 2 4 66 88 88': '24a 2*6a 2*8a 24b 2*6b 2*8b 2*8c',
  'SINGLES AND PAIRS|FF 3369 3669 3699': '2*F 3369a 3669b 3699c',
  'SINGLES AND PAIRS|11 22 33 44 55 66 77': { p: '2*xa 2*x+1a 2*x+2a 2*x+3a 2*x+4a 2*x+5a 2*x+6a', x: upTo(3) },
  'SINGLES AND PAIRS|11 357 99 11 357 99': '2*1a 357a 2*9a 2*1b 357b 2*9b',
  'SINGLES AND PAIRS|FF 2026 2026 2026': '2*F 2026a 2026b 2026c',
};

interface ConcreteHand {
  category: string;
  hand: string;
  variant?: 's2';
  /** How many of each tile the hand needs */
  tiles: Record<string, number>;
  /** How many of those may be jokers */
  jokerable: Record<string, number>;
}

const SUIT_ORDERS = ['BCO', 'BOC', 'CBO', 'COB', 'OBC', 'OCB'];

function expandPattern({ p, x = [0], y = [0] }: Pattern): Pick<ConcreteHand, 'tiles' | 'jokerable'>[] {
  const found = new Map<string, Pick<ConcreteHand, 'tiles' | 'jokerable'>>();
  const freeSuits = p.includes('p') ? ['B', 'C', 'O'] : ['B'];
  const winds = p.includes('v') ? ['N', 'E', 'W', 'S'] : ['N'];

  for (const order of SUIT_ORDERS) for (const free of freeSuits) for (const wind of winds) for (const xn of x) for (const yn of y) {
    if (y.length > 1 && xn === yn) continue;
    const suits: Record<string, string> = { a: order[0], b: order[1], c: order[2], p: free };
    const tiles: Record<string, number> = {};
    const jokerable: Record<string, number> = {};
    const add = (tile: string, count: number) => {
      tiles[tile] = (tiles[tile] ?? 0) + count;
      if (count >= 3) jokerable[tile] = (jokerable[tile] ?? 0) + count;
    };

    for (const token of p.split(' ')) {
      const group = token.match(/^(\d)\*(.+)$/);
      if (group) {
        const [, count, tile] = group;
        const numbered = tile.match(/^(\d|x|y)(?:\+(\d))?([abcp])$/);
        if (numbered) {
          const base = numbered[1] === 'x' ? xn : numbered[1] === 'y' ? yn : Number(numbered[1]);
          add(`${base + Number(numbered[2] ?? 0)}${suits[numbered[3]]}`, Number(count));
        } else if (tile === '0') add('DO', Number(count));
        else if (tile === 'v') add(wind, Number(count));
        else if (tile[0] === 'D') add(`D${suits[tile[1]]}`, Number(count));
        else add(tile, Number(count));
      } else if (/^\d/.test(token)) {
        const suit = suits[token[token.length - 1]];
        for (const n of token.slice(0, -1)) add(n === '0' ? 'DO' : `${n}${suit}`, 1);
      } else {
        for (const tile of token) add(tile, 1);
      }
    }

    found.set(JSON.stringify([Object.entries(tiles).sort(), Object.entries(jokerable).sort()]), { tiles, jokerable });
  }
  return [...found.values()];
}

let concreteHands: ConcreteHand[] | null = null;

/** Every exact set of tiles that makes a hand on the card */
export function allConcreteHands(): ConcreteHand[] {
  concreteHands ??= Object.entries(handData).flatMap(([category, entries]) => entries.flatMap(entry =>
    ([undefined, 's2'] as const).flatMap(variant => {
      const pattern = HAND_PATTERNS[`${category}|${entry.h}${variant ? `|${variant}` : ''}`];
      if (!pattern) return [];
      return expandPattern(typeof pattern === 'string' ? { p: pattern } : pattern).map(tiles => ({ category, hand: entry.h, variant, ...tiles }));
    })));
  return concreteHands;
}

export interface HandMatch {
  category: string;
  hand: string;
  variant?: 's2';
  /** How many of the hand's 14 tiles are in the photo, jokers included */
  tilesMatched: number;
}

export const HAND_SIZE = 14;

export interface HandPhotoMatches {
  /** The tiles in the photo complete exactly one hand on the card */
  isSure: boolean;
  jokers: number;
  matches: HandMatch[];
}

/** The hands on the card closest to the tiles in a photo, best first. */
export function matchHands(reading: HandPhotoReading, limit = 3): HandPhotoMatches {
  const likely: Record<string, number> = {};
  const expected: Record<string, number> = {};
  /** expectedUpTo[tile][n]: how many of the n tiles a hand needs we expect to be there */
  const expectedUpTo: Record<string, number[]> = {};
  for (const tile of TILE_IDS) {
    const odds = reading.counts[tile] ?? [1];
    likely[tile] = odds.indexOf(Math.max(...odds));
    expected[tile] = odds.reduce((sum, odd, n) => sum + odd * n, 0);
    expectedUpTo[tile] = Array.from({ length: 15 }, (_, need) => odds.reduce((sum, odd, n) => sum + odd * Math.min(need, n), 0));
  }

  const best = new Map<string, HandMatch & { closeness: number; jokersNeeded: number }>();
  for (const { category, hand, variant, tiles, jokerable } of allConcreteHands()) {
    let tilesMatched = 0, closeness = 0, jokerRoom = 0, expectedJokerRoom = 0;
    for (const [tile, need] of Object.entries(tiles)) {
      const canBeJoker = jokerable[tile] ?? 0;
      const have = Math.min(need, likely[tile]);
      tilesMatched += have;
      jokerRoom += Math.min(canBeJoker, need - have);
      closeness += expectedUpTo[tile][need];
      expectedJokerRoom += Math.min(canBeJoker, need - expectedUpTo[tile][need]);
    }
    const jokersNeeded = Math.min(likely.J, jokerRoom);
    tilesMatched += jokersNeeded;
    closeness += Math.min(expected.J, expectedJokerRoom);

    const key = `${category}|${hand}`;
    const current = best.get(key);
    if (!current || closeness > current.closeness) best.set(key, { category, hand, variant, tilesMatched, closeness, jokersNeeded });
  }

  const ranked = [...best.values()].sort((a, b) => b.closeness - a.closeness);
  const complete = ranked.filter(match => match.tilesMatched === HAND_SIZE);
  const isComplete = complete[0] === ranked[0];
  return {
    isSure: isComplete && complete.length === 1,
    // In a complete hand, jokers can only be the tiles nothing else accounts for. That beats counting
    // them, because a white dragon's frame is sometimes mistaken for a joker.
    jokers: isComplete ? ranked[0].jokersNeeded : likely.J,
    matches: ranked.slice(0, limit).map(({ category, hand, variant, tilesMatched }) => ({ category, hand, variant, tilesMatched })),
  };
}
