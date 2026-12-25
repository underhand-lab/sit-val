import { decodeCsv, parseCsv } from './csvText';
import { parseXlsx } from './xlsx';

export const SHEET_ACCEPT = '.csv,.xlsx';

const startsWith = (buffer: ArrayBuffer, ...signature: number[]) => {
  const head = new Uint8Array(buffer, 0, Math.min(signature.length, buffer.byteLength));
  return head.length === signature.length && signature.every((byte, index) => head[index] === byte);
};

/** 확장자가 틀려도 읽을 수 있게 내용으로 형식을 정한다. */
export async function readSheet(file: File): Promise<string[][]> {
  const buffer = await file.arrayBuffer();
  if (startsWith(buffer, 0xd0, 0xcf, 0x11, 0xe0)) throw new Error('예전 엑셀 형식(.xls)이거나 암호가 걸린 파일입니다. 암호 없는 .xlsx나 CSV로 저장해 올려주세요.');
  return startsWith(buffer, 0x50, 0x4b) ? parseXlsx(buffer) : parseCsv(decodeCsv(buffer));
}
