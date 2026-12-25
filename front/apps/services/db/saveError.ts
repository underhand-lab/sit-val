export function toSaveError(error: { code?: string; message?: string }, duplicateMessage: string) {
  if (error.code === '23505') return new Error(duplicateMessage);
  return new Error(error.message || '저장에 실패했습니다.');
}
