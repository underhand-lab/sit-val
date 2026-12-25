import * as Hangul from 'hangul-js';

export const toLetters = (text: string) => Hangul.disassemble(text.toLowerCase()).join('');

/** 띄어쓰기로 나눈 단어가 모두 들어 있는지 본다. 입력 중인 한글도 자모 단위로 맞춘다. */
export function matchesWords(text: string, query: string) {
  const target = toLetters(text);
  return query.split(/\s+/).filter(Boolean).every((word) => target.includes(toLetters(word)));
}
