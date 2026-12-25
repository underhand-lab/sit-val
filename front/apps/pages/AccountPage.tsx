import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { Div, Button, InputNumber } from '@shared/bridges/UIBridge';
import { useNavigate } from 'react-router-dom';
import { db } from '../services/db';
import { openLoginModal } from '../services/authModal';
import { FormRow } from '../common/components/FormRow';
import { MyItemsPanel } from '../features/account/MyItemsPanel';
import { introducePanelTools } from '../features/hierarchy/introducePanelTools';
import { VisualizerList } from '../features/visualizer/components/VisualizerList';

const LAYOUT_KEY = 'account-panels-layout';

type AccountPanel = {
  id?: string;
  type: string;
  name: string;
  Component: React.ComponentType<any>;
  props?: Record<string, any>;
};

// 저장된 탭 배치에는 예전 props가 남아 있을 수 있어 종류를 컴포넌트에 고정한다.
const MY_ITEM_PANELS: AccountPanel[] = [
  { type: 'account-my-leagues', name: '내 리그', Component: () => <MyItemsPanel kind="league" /> },
  { type: 'account-my-teams', name: '내 팀', Component: () => <MyItemsPanel kind="team" /> },
  { type: 'account-my-players', name: '내 선수', Component: () => <MyItemsPanel kind="player" /> },
  { type: 'account-my-lineups', name: '내 라인업', Component: () => <MyItemsPanel kind="lineup" /> },
];

introducePanelTools(LAYOUT_KEY, MY_ITEM_PANELS.filter(({ type }) => type === 'account-my-teams'));

interface AccountSettingsPanelProps {
  email: string;
  nickname: string;
  setNickname: (value: string) => void;
  message: string | null;
  isLoading: boolean;
  inputStyle: React.CSSProperties;
  handleUpdateNickname: (e: React.FormEvent) => Promise<void>;
  handleLogout: () => Promise<void>;
}

const AccountSettingsPanel: React.FC<AccountSettingsPanelProps> = ({
  email,
  nickname,
  setNickname,
  message,
  isLoading,
  inputStyle,
  handleUpdateNickname,
  handleLogout,
}) => (
  <Div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
    <FormRow label="이메일 계정">
      <input value={email} disabled style={{ ...inputStyle, opacity: 0.5, cursor: 'not-allowed' }} />
    </FormRow>

    <form onSubmit={handleUpdateNickname} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <FormRow label="닉네임">
        <InputNumber
          type="text"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="닉네임 입력"
          required
          style={inputStyle}
        />
      </FormRow>

      {message && <Div style={{ color: 'var(--panel-primary)', fontSize: '12px', textAlign: 'center' }}>{message}</Div>}

      <Button type="submit" disabled={isLoading} style={{ height: '45px' }}>
        {isLoading ? '처리 중...' : '닉네임 변경'}
      </Button>
    </form>

    <Button
      onClick={handleLogout}
      style={{ width: '100%', backgroundColor: '#666', color: 'white', height: '45px' }}
    >
      로그아웃
    </Button>
  </Div>
);

const AccountPage: React.FC = () => {
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [accountPanels, setAccountPanels] = useState<AccountPanel[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      const user = await db.getCurrentUser();
      if (!user) {
        openLoginModal();
        navigate('/');
        return;
      }
      setEmail(user.email || '');
      setNickname(user.user_metadata?.nickname || '');
    };
    fetchUser();
  }, [navigate]);

  const handleUpdateNickname = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);
    try {
      await db.updateNickname(nickname);
      setMessage('닉네임이 성공적으로 변경되었습니다.');
    } catch (err: any) {
      setMessage(`에러: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [nickname]);

  const handleLogout = useCallback(async () => {
    if (confirm('정말로 로그아웃 하시겠습니까?')) {
      try {
        await db.signOut();
        navigate('/');
      } catch (err: any) {
        alert(`로그아웃 실패: ${err.message}`);
      }
    }
  }, [navigate]);

  const inputStyle = useMemo<React.CSSProperties>(() => ({
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid var(--panel-surface)',
    backgroundColor: 'var(--panel-background)',
    color: 'var(--panel-text)',
    fontSize: '14px',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box'
  }), []);

  const settingsPanelProps = useMemo(
    () => ({
      email,
      nickname,
      setNickname,
      message,
      isLoading,
      inputStyle,
      handleUpdateNickname,
      handleLogout,
    }),
    [email, nickname, message, isLoading, inputStyle, handleUpdateNickname, handleLogout]
  );

  const panelToolOptions = useMemo<AccountPanel[]>(() => ([
    ...MY_ITEM_PANELS,
    {
      type: 'account-settings',
      name: '계정 설정',
      Component: AccountSettingsPanel,
      props: {
        ...settingsPanelProps,
        lockRemove: true,
      },
    },
  ].map(panel => ({ ...panel, id: panel.type }))), [settingsPanelProps]);

  useEffect(() => {
    setAccountPanels((prev) => {
      if (prev.length > 0 || panelToolOptions.length === 0) return prev;
      const initialPanels = ['account-settings', ...MY_ITEM_PANELS.map(({ type }) => type)]
        .map((type) => panelToolOptions.find((option) => option.type === type))
        .filter(Boolean) as AccountPanel[];
      return initialPanels.length > 0 ? initialPanels : [panelToolOptions[0]];
    });
  }, [panelToolOptions]);

  useEffect(() => {
    setAccountPanels((prev) => {
      const next = prev.map((panel) => {
        const option = panelToolOptions.find(candidate => candidate.type === panel.type);
        if (!option || panel === option) return panel;
        return { ...option, id: panel.id ?? option.id };
      });
      const changed = next.some((panel, index) => panel !== prev[index]);
      return changed ? next : prev;
    });
  }, [panelToolOptions]);

  const handleAddAccountPanel = (option: AccountPanel) => {
    setAccountPanels((prev) => {
      if (prev.some((panel) => panel.type === option.type)) return prev;
      return [...prev, option];
    });
  };

  return (
    <Div
      id="wrapper"
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
      }}
    >
      <VisualizerList
        tools={accountPanels}
        data={null}
        toolOptions={panelToolOptions}
        onAddTool={handleAddAccountPanel}
        onToolsSync={setAccountPanels}
        storageKey={LAYOUT_KEY}
      />
    </Div>
  );
};

export default AccountPage;
