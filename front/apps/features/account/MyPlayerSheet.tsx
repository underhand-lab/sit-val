import { useState, type ReactNode } from 'react';
import { Button } from '@shared/bridges/UIBridge';
import { FormRow } from '../../common/components/FormRow';
import { VisibilitySelect } from '../../common/components/VisibilitySelect';
import { db } from '../../services/db';
import { parsePlayerSheet, PLAYER_TEMPLATE } from '../sheet/playerSheet';
import { describeSaved, downloadCsv, SheetUpload } from '../sheet/SheetUpload';

interface Props {
  heading: ReactNode;
  createButton: ReactNode;
  onSaved: () => void;
}

/** 팀 없이 선수 기록만 파일로 등록한다. */
export function MyPlayerSheet({ heading, createButton, onSaved }: Props) {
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
    <SheetUpload heading={heading} onUpload={upload} options={<>
      <FormRow label="새 선수 공개 범위">
        <VisibilitySelect isPrivate={isPrivate} onChange={setIsPrivate} />
      </FormRow>
      <Button onClick={() => downloadCsv(PLAYER_TEMPLATE, '선수 양식.csv')} style={{ margin: 0, justifySelf: 'start' }}>양식 받기</Button>
    </>}>
      {createButton}
    </SheetUpload>
  );
}
