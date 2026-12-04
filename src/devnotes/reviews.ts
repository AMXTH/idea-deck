import data from './reviews.json';

/** Edits Claude finished, waiting for the owner's review. Updated with each build. */
export type ReviewItem = { issue: number; title: string; summary: string; route: string; round?: number };

/** A review is keyed by issue and round, so an edit sent back and redone shows up again. */
export const reviewKey = (r: ReviewItem) => `${r.issue}:${r.round ?? 1}`;
export const REVIEWS = data as ReviewItem[];
