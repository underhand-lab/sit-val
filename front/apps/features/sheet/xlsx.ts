const decoder = new TextDecoder();

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** ZIP 끝의 목록을 읽어, 이름으로 파일을 꺼내는 함수를 돌려준다. */
function openZip(buffer: ArrayBuffer) {
  const view = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('엑셀 파일을 읽을 수 없습니다.');
  const entries = new Map<string, { method: number; size: number; offset: number }>();
  let at = view.getUint32(end + 16, true);
  for (let left = view.getUint16(end + 10, true); left > 0; left--) {
    const nameLength = view.getUint16(at + 28, true);
    entries.set(decoder.decode(new Uint8Array(buffer, at + 46, nameLength)), {
      method: view.getUint16(at + 10, true), size: view.getUint32(at + 20, true), offset: view.getUint32(at + 42, true),
    });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return async (name: string): Promise<Document | null> => {
    const entry = entries.get(name);
    if (!entry) return null;
    const start = entry.offset + 30 + view.getUint16(entry.offset + 26, true) + view.getUint16(entry.offset + 28, true);
    const data = new Uint8Array(buffer, start, entry.size);
    return new DOMParser().parseFromString(decoder.decode(entry.method === 0 ? data : await inflate(data)), 'application/xml');
  };
}

const all = (node: Document | Element, tag: string) => [...node.getElementsByTagNameNS('*', tag)];

/** 한자 읽기처럼 덧붙은 글자(rPh)는 뺀다. */
const textOf = (node: Element) => all(node, 't')
  .filter((text) => (text.parentNode as Element).localName !== 'rPh').map((text) => text.textContent ?? '').join('');

const columnOf = (reference: string) =>
  [...reference.replace(/\d/g, '')].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;

/** 첫 번째 시트를 읽는다. 결과의 순서는 엑셀의 행 순서와 같다. */
export async function parseXlsx(buffer: ArrayBuffer): Promise<string[][]> {
  const read = openZip(buffer);
  const [workbook, links, shared] = await Promise.all([
    read('xl/workbook.xml'), read('xl/_rels/workbook.xml.rels'), read('xl/sharedStrings.xml'),
  ]);
  const linkId = workbook && [...(all(workbook, 'sheet')[0]?.attributes ?? [])].find(({ localName, prefix }) => localName === 'id' && prefix)?.value;
  const target = links && all(links, 'Relationship').find((link) => link.getAttribute('Id') === linkId)?.getAttribute('Target');
  const sheet = target ? await read(target.startsWith('/') ? target.slice(1) : `xl/${target}`) : null;
  if (!sheet) throw new Error('엑셀 파일에서 시트를 찾을 수 없습니다.');

  const strings = shared ? all(shared, 'si').map(textOf) : [];
  const rows: string[][] = [];
  all(sheet, 'row').forEach((row) => {
    const cells: string[] = [];
    all(row, 'c').forEach((cell) => {
      const reference = cell.getAttribute('r');
      const type = cell.getAttribute('t');
      const value = all(cell, 'v')[0]?.textContent ?? '';
      const text = type === 's' ? strings[Number(value)] ?? '' : type === 'inlineStr' ? textOf(cell) : value;
      cells[reference ? columnOf(reference) : cells.length] = text.trim();
    });
    rows[row.hasAttribute('r') ? Number(row.getAttribute('r')) - 1 : rows.length] = Array.from(cells, (cell) => cell ?? '');
  });
  return Array.from(rows, (row) => row ?? []);
}
