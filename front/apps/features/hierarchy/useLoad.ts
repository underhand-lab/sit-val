import { useEffect, useState } from 'react';

type Load<T> = (key: string) => Promise<T>;
type LoadState<T> = { key?: string; data?: T; error?: string };

const remembered = new Map<Load<unknown>, Map<string, unknown>>();

function remember<T>(load: Load<T>, key: string, data: T) {
  const byKey = remembered.get(load) ?? new Map<string, unknown>();
  remembered.set(load, byKey.set(key, data));
}

interface LoadOptions {
  /** 바뀔 때마다 다시 불러온다. 새 내용이 올 때까지 이전 내용을 유지한다. */
  revision?: number;
  /** 전에 불러온 내용을 먼저 보여주고 새로 확인한다. */
  keep?: boolean;
}

/** key가 바뀔 때마다 다시 불러온다. key가 없으면 불러오지 않는다. */
export function useLoad<T>(key: string | undefined, load: Load<T>, { revision = 0, keep = false }: LoadOptions = {}) {
  const [state, setState] = useState<LoadState<T>>({});

  useEffect(() => {
    if (!key) return;
    let active = true;
    load(key)
      .then((data) => {
        if (keep) remember(load, key, data);
        if (active) setState({ key, data });
      })
      .catch((error) => { if (active) setState({ key, error: error instanceof Error ? error.message : '목록을 불러오지 못했습니다.' }); });
    return () => { active = false; };
  }, [keep, key, load, revision]);

  const known = keep && key ? remembered.get(load) : undefined;
  const current: LoadState<T> | undefined = !key ? undefined
    : state.key === key ? state
    : known?.has(key) ? { key, data: known.get(key) as T } : undefined;
  return { data: current?.data, error: current?.error, isLoading: Boolean(key) && !current };
}
