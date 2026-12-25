import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { StatusMessage } from '../../common/components/StatusMessage';
import { toLetters } from '../../common/utils/hangulMatch';
import { moveFocus } from './moveByKey';
import { SearchRowContent, type SearchRowData } from './SearchRowContent';
import { useAnchoredPanel } from './useAnchoredPanel';

const LIST_LIMIT = 100;

export interface SearchSelectOption extends SearchRowData {
  value: string;
}

interface Props {
  /** 무엇을 찾는지. 예: 리그 검색 */
  label: string;
  value: string;
  options: SearchSelectOption[];
  onChange: (value: string) => void;
  /** 있으면 같은 이름이 없는 검색어를 새 항목으로 추가할 수 있다. */
  create?: { suffix: string; onCreate: (name: string) => void };
}

const textOf = ({ year, league, name, parent }: SearchRowData) => [year, league, name, parent].filter(Boolean).join(' ');

/** 화면 안에서 하나를 고르는 칸. 누르면 칸이 그대로 검색 입력창이 되고 바로 아래에 목록이 붙는다. */
export function SearchSelect({ label, value, options, onChange, create }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const query = useDeferredValue(searchTerm.trim());
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const panelStyle = useAnchoredPanel(inputRef, isOpen);
  const selected = options.find((option) => option.value === value);
  const selectedText = selected ? textOf(selected) : '';
  const index = useMemo(() => isOpen ? options.map((option) => ({ option, letters: toLetters(textOf(option)) })) : [], [isOpen, options]);
  const found = useMemo(() => {
    const words = query.split(/\s+/).filter(Boolean).map(toLetters);
    return index.filter(({ letters }) => words.every((word) => letters.includes(word))).map(({ option }) => option);
  }, [index, query]);

  const canCreate = Boolean(create && query) && !options.some(({ name }) => name.toLowerCase() === query.toLowerCase());

  useEffect(() => {
    if (resultsRef.current) resultsRef.current.scrollTop = 0;
  }, [query]);

  const open = () => {
    setSearchTerm('');
    setIsOpen(true);
  };
  /** 포커스가 있는 동안만 열려 있게 한다. */
  const close = () => {
    setIsOpen(false);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };
  const handleBlur = ({ relatedTarget }: FocusEvent) => {
    if (relatedTarget !== inputRef.current && !panelRef.current?.contains(relatedTarget)) setIsOpen(false);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      close();
      return;
    }
    if (inputRef.current) moveFocus(event, inputRef.current, panelRef.current, () => {
      if (found[0]) select(found[0].value);
      else if (canCreate) add();
    });
  };
  const select = (next: string) => {
    close();
    onChange(next);
  };
  const add = () => {
    close();
    create?.onCreate(query);
  };

  return (
    <div className="search-select" onBlur={handleBlur} onKeyDown={handleKeyDown}>
      <input ref={inputRef} type="text" role="combobox" autoComplete="off" aria-label={label} aria-expanded={isOpen}
        aria-haspopup="dialog" aria-controls={isOpen ? listId : undefined}
        placeholder={isOpen && selectedText ? selectedText : label} value={isOpen ? searchTerm : selectedText}
        onFocus={() => { if (!isOpen) open(); }} onChange={(event) => setSearchTerm(event.target.value)} />
      {isOpen && createPortal(
        <div ref={panelRef} id={listId} role="dialog" aria-label={label} className="search-select-panel analysis-search-panel"
          style={panelStyle} onMouseDown={(event) => event.preventDefault()}>
          <div className="analysis-search-results" ref={resultsRef}>
            {found.slice(0, LIST_LIMIT).map((option) => (
              <button key={option.value} type="button" aria-current={option.value === value ? 'true' : undefined}
                className="analysis-search-row analysis-search-result" onClick={() => select(option.value)}>
                <SearchRowContent {...option} />
              </button>
            ))}
            {canCreate && (
              <button type="button" className="analysis-search-row analysis-search-result" onClick={add}>
                <SearchRowContent name={query} parent={create?.suffix} />
              </button>
            )}
            {found.length === 0 && !canCreate && <StatusMessage title={query ? '검색 결과가 없습니다.' : '고를 수 있는 항목이 없습니다.'} />}
            {found.length > LIST_LIMIT && <StatusMessage title={`${found.length - LIST_LIMIT}개가 더 있습니다. 검색어로 좁혀주세요.`} />}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
