import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

/** 로그인한 사용자의 id. 확인 전에는 undefined, 로그인하지 않았으면 null이다. */
export function useUserId() {
  const [userId, setUserId] = useState<string | null>();
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => subscription.unsubscribe();
  }, []);
  return userId;
}
