import { useState } from 'react';
import { Button } from '@shared/bridges/UIBridge';
import { VisibilitySelect } from '../../common/components/VisibilitySelect';
import { db } from '../../services/db';
import { parsePlayerSheet, PLAYER_TEMPLATE } from '../sheet/playerSheet';
import { describeSaved, downloadCsv, SheetUpload } from '../sheet/SheetUpload';

/** 팀 없이 선수 기록만 파일로 등록한다. */
export function MyPlayerSheet({ onSaved }: { onSaved: () => void }) {
  const [isPrivate, setIsPrivate] = useState(false);

  const upload = async (rows: string[][]) => {
    const parsed = parsePlayerSheet(rows, { kind: 'player' });
    if (parsed.errors.length) return parsed.errors;
    const limitError = await db.explainPlayerLimit(parsed.players.filter(({ id }) => !id).length);
    if (limitError) return [limitError];
    await db.savePlayerSheet(parsed.players, isPrivate);
    alert(describeSaved(parsed));
    onSaved();
  };

  return (
    <SheetUpload onUpload={upload}>
      <Button onClick={() => downloadCsv(PLAYER_TEMPLATE, '선수 양식.csv')} style={{ margin: 0 }}>양식 받기</Button>
      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap' }}>
        추가할 선수
        <VisibilitySelect isPrivate={isPrivate} onChange={setIsPrivate} />
      </label>
    </SheetUpload>
  );
}
