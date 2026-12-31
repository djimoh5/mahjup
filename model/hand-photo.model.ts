import { AIDecisionAnswer, AIDecisionQuestion } from './ai.model';

/** Every kind of tile in an American set: suits 1-9 (B bams, C craks, O dots), winds, dragons, flower, joker. */
export const TILE_IDS: string[] = [
    ...['B', 'C', 'O'].flatMap(suit => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `${n}${suit}`)),
    'N', 'E', 'W', 'S', 'DB', 'DC', 'DO', 'F', 'J'
];

/** What the photo reader saw. `counts[tile][n]` is the probability that there are exactly n of that tile. */
export interface HandPhotoReading {
    counts: { [tile: string]: number[] };
}

const SCOPE_KEY = 'has_tiles';

const SUIT_LOOKS = {
    B: n => n === 1 ? 'one bam: a single bird (often a peacock or sparrow), usually with a small number 1' : `${n} bam: ${n} green bamboo sticks, usually with a small number ${n}`,
    C: n => `${n} crak: a Chinese character for ${n} above a red Chinese character, usually with a small number ${n}`,
    O: n => `${n} dot: ${n} round circle${n === 1 ? '' : 's'}, usually with a small number ${n}`
};

const HONOR_LOOKS = {
    N: 'north wind: a black Chinese character, usually with the letter N',
    E: 'east wind: a black Chinese character, usually with the letter E',
    W: 'west wind: a black Chinese character, usually with the letter W',
    S: 'south wind: a black Chinese character, usually with the letter S',
    DB: 'green dragon: a green dragon or a single green Chinese character, with no number',
    DC: 'red dragon: a red dragon or a single red Chinese character, with no number',
    DO: 'white dragon, also called soap: an empty rectangular frame or a blank face, with no number',
    F: 'flower or season: a picture of a flower, plant or person; every flower and season design counts as the same tile',
    J: 'joker: marked with the word JOKER or a jester, or covered with a joker sticker'
};

export function describeTile(tile: string): string {
    return HONOR_LOOKS[tile] || SUIT_LOOKS[tile[1]](Number(tile[0]));
}

function maxCount(tile: string): number {
    return tile === 'F' || tile === 'J' ? 8 : 4;
}

/** Tables are usually covered in discards, so every question has to say which tiles count. */
const THE_HAND = 'The photo shows one player\'s American mahjong hand: up to 14 tiles lined up neatly side by side, usually in a rack. '
    + 'Loose tiles scattered elsewhere on the table are discards from earlier and are not part of the hand.';

/** One narrow question per kind of tile. Working out which hand they make is done in code, not by the model. */
export function handPhotoQuestions(): AIDecisionQuestion[] {
    return [
        { key: SCOPE_KEY, type: 'boolean', instructions: 'Does this picture show one or more game tiles, such as mahjong tiles with symbols, numbers or characters on them?' },
        ...TILE_IDS.map((tile): AIDecisionQuestion => ({
            key: tile,
            type: 'choice',
            instructions: `${THE_HAND} Looking only at the lined-up hand and ignoring loose tiles and printed cards, exactly how many tiles in the hand are this tile? ${describeTile(tile)}.`,
            choices: Array.from({ length: maxCount(tile) + 1 }, (_, n) => ({ value: String(n), description: n === 0 ? 'This tile does not appear.' : `This tile appears exactly ${n} time${n === 1 ? '' : 's'}.` }))
        }))
    ];
}

/** Null when the photo does not show readable tiles. */
export function readHandPhotoAnswers(answers: AIDecisionAnswer[]): HandPhotoReading | null {
    const byKey: { [key: string]: AIDecisionAnswer } = {};
    answers.forEach(a => byKey[a.key] = a);

    if (!(byKey[SCOPE_KEY]?.probability >= 0.5)) {
        return null;
    }

    const counts: { [tile: string]: number[] } = {};
    for (const tile of TILE_IDS) {
        const probabilities = byKey[tile]?.probabilities;
        if (!probabilities?.length) {
            return null;
        }

        counts[tile] = Array.from({ length: maxCount(tile) + 1 }, (_, n) => probabilities.find(p => p.value === String(n))?.probability ?? 0);
    }

    return { counts };
}
