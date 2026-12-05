export const GAME_STATUSES = [
    "Want to Play",
    "Playing",
    "Completed",
    "Dropped",
] as const;

export type GameStatus = (typeof GAME_STATUSES)[number];

export function isGameStatus(value: unknown): value is GameStatus {
    return GAME_STATUSES.includes(value as GameStatus);
}