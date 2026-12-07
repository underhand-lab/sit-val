import { supabase } from './supabaseClient';
import type { PlayerApiArgs, PlayerApiOperation, PlayerApiSuccess } from '../../../backend/players/contracts';

const apiUrl = import.meta.env.VITE_PLAYERS_API_URL || '/api/players';

export async function callPlayerApi<T = unknown, Operation extends PlayerApiOperation = PlayerApiOperation>(
  operation: Operation,
  args: PlayerApiArgs[Operation],
): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(session?.access_token ? { authorization: `Bearer ${session.access_token}` } : {}),
    },
    body: JSON.stringify({ operation, args }),
  });
  const payload = await response.json() as PlayerApiSuccess<T> | { error: string };
  if (!response.ok || !('data' in payload)) throw new Error('error' in payload ? payload.error : '선수 데이터 요청에 실패했습니다.');
  return payload.data;
}
