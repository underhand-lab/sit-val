import { useEffect, useState } from 'react';

type LoadState<T> = { key: string; data?: T; error?: string };

/** key가 바뀔 때마다 다시 불러온다. key가 없으면 불러오지 않는다. */
export function useLoad<T>(key: string | undefined, load: (key: string) => Promise<T>) {
  const [state, setState] = useState<LoadState<T>>({ key: '' });

  useEffect(() => {
    if (!key) return;
    let active = true;
    load(key)
      .then((data) => { if (active) setState({ key, data }); })
      .catch((error) => { if (active) setState({ key, error: error instanceof Error ? error.message : '목록을 불러오지 못했습니다.' }); });
    return () => { active = false; };
  }, [key, load]);

  const current = state.key === key ? state : undefined;
  return { data: current?.data, error: current?.error, isLoading: Boolean(key) && !current };
}
