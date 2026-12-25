type QueryResult<T> = PromiseLike<{ data: T[] | null; error: any }>;

const PAGE_SIZE = 1000;
const ID_CHUNK_SIZE = 300;

export const rows = async <T>(query: QueryResult<T>): Promise<T[]> => {
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
};

export async function allRows<T>(fetchPage: (from: number, to: number) => QueryResult<T>): Promise<T[]> {
  const result: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const page = await rows(fetchPage(from, from + PAGE_SIZE - 1));
    result.push(...page);
    if (page.length < PAGE_SIZE) return result;
  }
}

export async function rowsByIds<T>(ids: string[], fetchChunk: (ids: string[]) => QueryResult<T>): Promise<T[]> {
  const unique = [...new Set(ids)];
  const chunks = Array.from({ length: Math.ceil(unique.length / ID_CHUNK_SIZE) },
    (_, index) => unique.slice(index * ID_CHUNK_SIZE, (index + 1) * ID_CHUNK_SIZE));
  return (await Promise.all(chunks.map((chunk) => rows(fetchChunk(chunk))))).flat();
}
