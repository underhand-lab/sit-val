import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Button, Div, InputFile, Modal } from '@shared/bridges/UIBridge';
import { saveBlobWithPicker } from '@shared/utils/save-blob';
import { openLoginModal } from '../../services/authModal';
import { db } from '../../services/db';
import type { ParsedSheet } from './playerSheet';
import { readSheet, SHEET_ACCEPT } from './readSheet';

export const downloadCsv = (csv: string, name: string) =>
  saveBlobWithPicker(new Blob([csv], { type: 'text/csv' }), name, [{ description: 'CSV', accept: { 'text/csv': ['.csv'] } }], false, '.csv');

export const describeSaved = ({ players, estimatedCount, ignoredColumns }: ParsedSheet) => {
  const updated = players.filter(({ id }) => id).length;
  return [
    `선수 ${players.length - updated}명을 추가하고 ${updated}명을 수정했습니다.`,
    estimatedCount && `땅볼과 뜬공이 비어 있는 ${estimatedCount}명은 나머지 아웃을 나눠 채운 추정값입니다.`,
    ignoredColumns.length && `쓰지 않은 열: ${ignoredColumns.join(', ')}`,
  ].filter(Boolean).join('\n');
};

interface Props {
  label?: string;
  /** 있으면 왼쪽에 제목을 두고 버튼을 오른쪽으로 모은다. */
  heading?: ReactNode;
  /** 있으면 파일을 고르기 전에 창을 열어 함께 고르게 한다. */
  options?: ReactNode;
  /** 저장하고, 저장할 수 없으면 이유를 돌려준다. */
  onUpload: (rows: string[][], userId?: string) => Promise<string[] | void>;
  /** 참이면 로그인하지 않아도 파일을 고를 수 있다. 이때 userId가 없다. */
  allowGuest?: boolean;
  /** 올리기 버튼 옆에 놓을 버튼 */
  children: ReactNode;
}

/** CSV나 엑셀 파일을 골라 바로 저장한다. */
export function SheetUpload({ label, heading, options, onUpload, allowGuest = false, children }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setErrors([]);
    setIsBusy(true);
    try {
      const user = await db.getCurrentUser();
      if (user || allowGuest) {
        const found = await onUpload(await readSheet(file), user?.id) ?? [];
        setErrors(found);
        if (!found.length) setIsOpen(false);
      } else if (confirm('파일을 올리려면 로그인이 필요합니다. 로그인한 뒤 파일을 다시 선택해주세요.')) openLoginModal();
    } catch (error) {
      setErrors([error instanceof Error ? error.message : '파일을 저장하지 못했습니다.']);
    } finally {
      input.value = '';
      setIsBusy(false);
    }
  };

  const pickFile = () => { if (!isBusy) inputRef.current?.click(); };
  const openOptions = () => {
    setErrors([]);
    setIsOpen(true);
  };
  const notes = <>
    <span style={{ fontSize: '13px', opacity: 0.7, textAlign: 'left' }}>직접 기록했거나 이용 권한이 있는 자료만 올려주세요.</span>
    {errors.length > 0 && (
      <Div role="alert" style={{ color: '#c0392b', fontSize: '13px', textAlign: 'left', maxHeight: '40vh', overflowY: 'auto' }}>
        <span>저장하지 않았습니다.</span>
        <ul style={{ margin: '4px 0 0', paddingLeft: '20px' }}>{errors.map((error) => <li key={error}>{error}</li>)}</ul>
      </Div>
    )}
  </>;

  return (
    <Div style={{ display: 'grid', gap: '8px' }}>
      <Div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
        {heading && <Div style={{ marginRight: 'auto' }}>{heading}</Div>}
        {label && <span style={{ width: '112px', flexShrink: 0 }}>{label}</span>}
        <InputFile ref={inputRef} accept={SHEET_ACCEPT} aria-label="CSV 또는 엑셀 파일" onChange={handleFile} style={{ display: 'none' }} />
        <Button disabled={isBusy} onClick={options ? openOptions : pickFile} style={{ margin: 0 }}>{isBusy ? '저장 중...' : '양식으로 추가'}</Button>
        {children}
      </Div>
      {!options && notes}
      {options && (
        <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="양식으로 추가"
          action={{ label: isBusy ? '저장 중...' : '파일 선택', onClick: pickFile }}>
          <Div style={{ display: 'grid', gap: '12px' }}>
            {options}
            {notes}
          </Div>
        </Modal>
      )}
    </Div>
  );
}
