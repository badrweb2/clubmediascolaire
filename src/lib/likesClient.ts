const LIKED_STORAGE_KEY = 'alhassan_liked_works_v1';

function readLikedSet(): Set<number> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(LIKED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0));
  } catch {
    return new Set();
  }
}

function writeLikedSet(set: Set<number>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage quota errors
  }
}

export function hasLikedWork(workId: number): boolean {
  if (!Number.isInteger(workId) || workId <= 0) return false;
  return readLikedSet().has(workId);
}

export function markWorkLiked(workId: number): void {
  if (!Number.isInteger(workId) || workId <= 0) return;
  const set = readLikedSet();
  set.add(workId);
  writeLikedSet(set);
}

export function unmarkWorkLiked(workId: number): void {
  if (!Number.isInteger(workId) || workId <= 0) return;
  const set = readLikedSet();
  set.delete(workId);
  writeLikedSet(set);
}

