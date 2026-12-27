import { handData } from '../data/hands';

/**
 * Points for winning with this hand: the card's value, doubled when no jokers were used.
 * Singles and Pairs hands can never use jokers, so they are not doubled.
 * `fallback` is the value to use for a hand that is not on the current card.
 */
export function winningScore(category: string, hand: string, jokers: number, fallback = 0): number {
  const value = handData[category]?.find(item => item.h === hand)?.v ?? fallback;
  return jokers === 0 && category !== 'SINGLES AND PAIRS' ? value * 2 : value;
}
