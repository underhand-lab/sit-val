import { Select } from '@shared/bridges/UIBridge';

const OPTIONS = [{ value: 'public', label: '전체 공개' }, { value: 'private', label: '비공개' }];

export function VisibilitySelect({ isPrivate, onChange }: { isPrivate: boolean; onChange: (isPrivate: boolean) => void }) {
  return <Select aria-label="공개 범위" options={OPTIONS} value={isPrivate ? 'private' : 'public'} onChange={(event) => onChange(event.target.value === 'private')} />;
}
