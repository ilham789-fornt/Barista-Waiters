import { ShiftId } from '../config/gameConfig';

const PREFIX = 'barista_waiters_v1_';

export function getBestStars(shiftId: ShiftId): number {
  try {
    const raw = window.localStorage.getItem(`${PREFIX}stars_${shiftId}`);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) ? Math.max(0, Math.min(3, parsed)) : 0;
  } catch {
    return 0;
  }
}

export function saveBestStars(shiftId: ShiftId, stars: number): void {
  try {
    const current = getBestStars(shiftId);
    if (stars > current) {
      window.localStorage.setItem(`${PREFIX}stars_${shiftId}`, String(stars));
    }
  } catch {
    // Ignore storage errors in private browsing mode
  }
}

export function getBestScore(shiftId: ShiftId): number {
  try {
    const raw = window.localStorage.getItem(`${PREFIX}score_${shiftId}`);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(shiftId: ShiftId, score: number): void {
  try {
    const current = getBestScore(shiftId);
    if (score > current) {
      window.localStorage.setItem(`${PREFIX}score_${shiftId}`, String(score));
    }
  } catch {
    // Ignore storage errors
  }
}

export function getMuted(): boolean {
  try {
    return window.localStorage.getItem(`${PREFIX}muted`) === '1';
  } catch {
    return false;
  }
}

export function setMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(`${PREFIX}muted`, muted ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}
