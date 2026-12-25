import { useState } from 'react';
import { Button, Div, InputCheckbox } from '@shared/bridges/UIBridge';
import { db } from '../../services/db';
import type { MyItemKind } from '../../services/db/myItemsRepository';

interface Props {
  kind: MyItemKind;
  selectedIds: string[];
  isAllSelected: boolean;
  onSelectAll: (isSelected: boolean) => void;
  /** 삭제하거나 공개 범위를 바꾼 뒤 */
  onDone: () => void;
}

const KINDS: Record<MyItemKind, { count: (count: number) => string; warning: string; remove: (ids: string[]) => Promise<void> }> = {
  league: { count: (count) => `리그 ${count}개를`, warning: '연동한 내 팀과 선수는 남고 연동만 해제됩니다.', remove: db.deleteMyLeagues },
  team: { count: (count) => `팀 ${count}개를`, warning: '이 팀의 내 라인업도 함께 삭제됩니다. 선수는 남습니다.', remove: db.deleteMyTeams },
  player: { count: (count) => `선수 ${count}명을`, warning: '팀과 내 라인업에서도 빠집니다.', remove: db.deleteMyPlayers },
  lineup: { count: (count) => `라인업 ${count}개를`, warning: '선수와 팀은 남습니다.', remove: db.deleteMyLineups },
};

/** 고른 항목을 한 번에 지우거나 공개 범위를 바꾼다. */
export function MyItemActions({ kind, selectedIds, isAllSelected, onSelectAll, onDone }: Props) {
  const [isBusy, setIsBusy] = useState(false);
  const count = selectedIds.length;

  const run = async (action: () => Promise<unknown>) => {
    setIsBusy(true);
    try {
      await action();
      onDone();
    } catch (error) {
      alert(error instanceof Error ? error.message : '변경하지 못했습니다.');
    } finally {
      setIsBusy(false);
    }
  };

  const remove = () => {
    if (!confirm(`${KINDS[kind].count(count)} 삭제하시겠습니까?\n${KINDS[kind].warning}\n되돌릴 수 없습니다.`)) return;
    run(() => KINDS[kind].remove(selectedIds));
  };

  const setPrivate = (isPrivate: boolean) => run(async () => {
    if (kind === 'team') {
      for (const id of selectedIds) await db.setTeamPrivate(id, isPrivate);
      return;
    }
    const changed = await db.setPlayersPrivate(selectedIds, isPrivate);
    if (changed < count) alert(`공용 기록의 사본 ${count - changed}명은 공개 범위를 바꿀 수 없어 그대로 두었습니다.`);
  });

  return (
    <Div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
      <InputCheckbox label="이 쪽 모두 선택" checked={isAllSelected} onChange={(event) => onSelectAll(event.target.checked)} />
      {count > 0 && (kind === 'player' || kind === 'team') && <>
        <Button disabled={isBusy} onClick={() => setPrivate(false)} style={{ margin: 0 }}>공개로</Button>
        <Button disabled={isBusy} onClick={() => setPrivate(true)} style={{ margin: 0 }}>비공개로</Button>
      </>}
      {count > 0 && <Button disabled={isBusy} onClick={remove} style={{ margin: 0 }}>{count}개 삭제</Button>}
    </Div>
  );
}
