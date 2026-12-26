const key = (userOid: string) => `mahjupTourSeen:${userOid}`;

export function hasSeenTutorial(userOid: string): boolean {
  return localStorage.getItem(key(userOid)) === '1';
}

export function markTutorialSeen(userOid: string): void {
  localStorage.setItem(key(userOid), '1');
}
