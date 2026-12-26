import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { recordRecentView, VIEW_PATHS } from '../../services/recentViews';
import { useUserId } from '../../services/useUserId';

/** 로그인한 사용자가 연 리그, 팀, 선수, 라인업을 이 브라우저에 남긴다. */
export function RecentViewRecorder() {
  const { pathname, search } = useLocation();
  const userId = useUserId();
  const id = new URLSearchParams(search).get('id');

  useEffect(() => {
    const path = VIEW_PATHS.find((candidate) => candidate === pathname);
    if (userId && path && id) recordRecentView(userId, { path, id });
  }, [id, pathname, userId]);

  return null;
}
