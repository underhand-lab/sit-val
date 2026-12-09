export function readAnalysisEdits(path: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(`sit-val:recent-edits:${path}`) ?? '[]');
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function recordAnalysisEdit(path: string, id: string) {
  try {
    const previous = readAnalysisEdits(path).filter(previousId => previousId !== id);
    localStorage.setItem(`sit-val:recent-edits:${path}`, JSON.stringify([id, ...previous]));
  } catch {
    // An unavailable browser store should not affect a successful save.
  }
}
