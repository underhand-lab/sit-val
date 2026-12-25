import { useState, type ReactNode } from 'react';
import { Button, Div } from '@shared/bridges/UIBridge';
import { TableScrollFade } from '@sit-val/components/TableScrollFade';
import './AbilityEditorTabs.css';

interface AbilityEditorTabsProps {
  label: string;
  infoContent: ReactNode;
  infoLabel?: string;
  batterContent: ReactNode;
  runnerContent: ReactNode;
  /** 없으면 저장 버튼을 숨긴다. */
  onSave?: () => void;
  canSave: boolean;
}

export function AbilityEditorTabs({ label, infoContent, infoLabel = '기본 정보', batterContent, runnerContent, onSave, canSave }: AbilityEditorTabsProps) {
  return (
    <EditorTabs label={label} onSave={onSave} canSave={canSave} tabs={[
      { label: infoLabel, icon: <PlayerInfoIcon />, content: infoContent },
      { label: '타격 능력', icon: <BatterIcon />, content: batterContent },
      { label: '주루 능력', icon: <RunnerIcon />, content: runnerContent },
    ]} />
  );
}

interface EditorTabsProps {
  label: string;
  /** action은 해당 탭이 열려 있을 때 저장 버튼 오른쪽에 놓인다. */
  tabs: { label: string; icon?: ReactNode; content: ReactNode; action?: ReactNode }[];
  initialTabIndex?: number;
  /** 없으면 저장 버튼을 숨긴다. */
  onSave?: () => void;
  canSave: boolean;
}

export function EditorTabs({ label, tabs, initialTabIndex = 0, onSave, canSave }: EditorTabsProps) {
  const [activeTabIndex, setActiveTabIndex] = useState(initialTabIndex);
  const activeTab = tabs[activeTabIndex];
  return (
    <Div style={{ display: 'grid', gap: '12px', textAlign: 'left', width: '100%', minWidth: 0 }}>
      <Div className="editor-tabs-header">
        <TableScrollFade className="editor-tabs-overflow">
          <Div role="tablist" aria-label={label} className="editor-tabs-list">
            {tabs.map((tab, index) => (
              <button key={index} type="button" role="tab" aria-selected={activeTabIndex === index}
                onClick={() => setActiveTabIndex(index)} style={tabStyle(activeTabIndex === index)}>
                {tab.icon}{tab.label}
              </button>
            ))}
          </Div>
        </TableScrollFade>
        <div className="editor-tabs-save">
          {onSave && <Button onClick={onSave} disabled={!canSave}>저장</Button>}
          {activeTab.action}
        </div>
      </Div>
      <section role="tabpanel" aria-label={activeTab.label} style={{ width: '100%', minWidth: 0 }}>
        {activeTab.content}
      </section>
    </Div>
  );
}

function tabStyle(active: boolean): React.CSSProperties {
  return {
    flexShrink: 0, whiteSpace: 'nowrap',
    display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px',
    border: active ? '1px solid #6799fa' : '1px solid color-mix(in srgb, var(--panel-text) 14%, transparent)',
    borderRadius: '10px', background: active ? '#6799fa' : 'color-mix(in srgb, var(--panel-surface) 58%, transparent)',
    color: active ? '#fff' : 'var(--panel-text)', cursor: 'pointer', font: 'inherit',
    backdropFilter: active ? 'none' : 'blur(12px)', WebkitBackdropFilter: active ? 'none' : 'blur(12px)',
    boxShadow: active ? '0 4px 12px rgba(0,0,0,0.12)' : 'none',
  };
}

function PlayerInfoIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
    <circle cx="8" cy="10" r="2" />
    <path d="M4.8 16a3.2 3.2 0 0 1 6.4 0M14 10h4M14 14h4" />
  </svg>;
}

function BatterIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
    <path d="M4.9 18.2 9 14.1c1.1-1.1 1.7-2.7 2.8-3.9l6.4-7.1a2.6 2.6 0 0 1 3.7 3.7l-7.1 6.4c-1.2 1.1-2.8 1.7-3.9 2.8l-4.1 4.1.5.5a.9.9 0 0 1-1.3 1.3L3.1 19a.9.9 0 0 1 1.3-1.3Z" />
  </svg>;
}

function RunnerIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path fill="currentColor" stroke="none" d="M12 5.8a4.1 4.1 0 0 1 8.1-1h2v1.5h-7.3v2.3h-1.2L12 7.4Z" />
    <path d="M19.3 6.4v.7a2.5 2.5 0 0 1-3.6 2.2M13.7 10.2l-3.5 5m3.5-5 3.1 2.9 3.4-2.2M12.8 10l-4-.4-3.1 3m4.5 2.6 5.2 2.1-2.2 4.3m-3-6.4-3.6 4.2-4.2.3" />
  </svg>;
}
