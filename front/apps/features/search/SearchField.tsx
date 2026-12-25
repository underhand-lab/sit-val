interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
}

/** 모든 검색 창이 함께 쓰는 입력 줄 */
export function SearchField({ label, value, onChange, onClose }: Props) {
  return (
    <div className="analysis-search-input">
      <input type="search" autoFocus value={value} placeholder={label} aria-label={label}
        onChange={(event) => onChange(event.target.value)} />
      <button type="button" onClick={onClose} aria-label="검색 닫기">✕</button>
    </div>
  );
}
