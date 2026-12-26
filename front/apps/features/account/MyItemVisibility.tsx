import { useState } from 'react';
import { VisibilitySelect } from '../../common/components/VisibilitySelect';
import { db } from '../../services/db';
import type { MyItem } from '../../services/db/myItemsRepository';

interface Props {
  kind: 'player' | 'team';
  item: MyItem;
  onChanged: () => void;
}

/** 목록에서 한 항목의 공개 범위를 바로 바꾼다. */
export function MyItemVisibility({ kind, item, onChanged }: Props) {
  const [isBusy, setIsBusy] = useState(false);

  const change = async (isPrivate: boolean) => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      if (kind === 'team') await db.setTeamPrivate(item.id, isPrivate);
      else if (await db.setPlayersPrivate([item.id], isPrivate) === 0) alert('공용 기록의 사본은 공개 범위를 바꿀 수 없습니다.');
      onChanged();
    } catch (error) {
      alert(error instanceof Error ? error.message : '변경하지 못했습니다.');
    } finally {
      setIsBusy(false);
    }
  };

  return <VisibilitySelect isPrivate={item.isPrivate} onChange={change} />;
}
