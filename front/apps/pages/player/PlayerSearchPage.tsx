import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Div } from '@shared/bridges/UIBridge';
import { db } from '../../services/db';
import type { NamedYearlyPlayer } from '../../services/db/playerDataProvider';
import { getPlayerAffiliations } from '../../services/playerAffiliation';
import { DataManagementView } from '../../common/components/DataManagementView';
import { ListItemCard } from '../../common/components/ListItemCard';

const PlayerSearchPage: React.FC<{ onSelect?: (id: string) => void; onClose?: () => void; onCreate?: () => void }> = ({ onSelect, onClose, onCreate }) => {
	const navigate = useNavigate();
	const [players, setPlayers] = useState<NamedYearlyPlayer[]>(db.getSyncCache('allYearlyPlayersWithNames') || []);
	const affiliations = useMemo(() => getPlayerAffiliations(players), [players]);
	const [isLoading, setIsLoading] = useState(players.length === 0);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	const loadPlayers = useCallback(async () => {
		try {
			setIsLoading(true);
			setErrorMessage(null);
			const data = await db.getAllYearlyPlayersWithNames();
			setPlayers(data);
		} catch (e) {
			console.error("데이터 로드 실패:", e);
			setErrorMessage(e instanceof Error ? e.message : '선수 데이터를 읽는 중 알 수 없는 오류가 발생했습니다.');
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		loadPlayers();
	}, [loadPlayers]);

	const handleDeletePlayer = async (id: string) => {
		if (window.confirm('정말로 이 선수를 삭제하시겠습니까?')) {
			try {
				await db.deleteYearlyPlayer(id);
				await loadPlayers(); // 목록 새로고침
			} catch (error: any) {
				alert(`삭제 실패: ${error.message}`);
			}
		}
	};

	return (
		<DataManagementView
			title="선수"
			items={players as (NamedYearlyPlayer & { creatorId?: string })[]}
			createPath="/player"
			isLoading={isLoading}
			errorMessage={errorMessage}
			onDeleteItem={handleDeletePlayer}
			compact={!!onSelect}
			onClose={onClose}
			onCreate={onCreate}
			renderItem={(p, isCreator, onDelete) => (
					<ListItemCard keyboardSelectable={!!onSelect} onClick={() => onSelect ? onSelect(p.id) : navigate(`/player?id=${encodeURIComponent(p.id)}`)} style={onSelect ? { width: '100%', boxSizing: 'border-box', backgroundColor: 'transparent', border: 'none', borderRadius: 0, borderBottom: '1px solid var(--panel-surface)', height: '100%', minWidth: 0, overflow: 'hidden', padding: '0 4px', transform: 'none', boxShadow: 'none' } : undefined}>
					<Div style={{ display: 'flex', alignItems: 'center', minWidth: 0, gap: '12px', flexGrow: 1 }}>
						<Div style={{ backgroundColor: 'var(--panel-surface)', flexShrink: 0, padding: '4px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', color: 'var(--panel-primary)' }}>{p.year}</Div>
						<Div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
							<span style={{ fontSize: '16px', fontWeight: 600, color: 'var(--panel-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
							{affiliations.get(p.id) && <span style={{ flexShrink: 1000, minWidth: 0, boxSizing: 'border-box', padding: '2px 8px', borderRadius: '6px', backgroundColor: 'var(--panel-surface)', fontSize: '12px', lineHeight: 1.5, color: 'var(--panel-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{affiliations.get(p.id)}</span>}
						</Div>
					</Div>
					{!onSelect && <span style={{ fontSize: '12px', color: 'var(--panel-text)', opacity: 0.4, marginRight: '10px' }}>{p.id}</span>}
					{isCreator && (
						<button onClick={(e) => { e.stopPropagation(); onDelete(p.id); }} style={{ background: 'none', border: 'none', color: 'red', cursor: 'pointer', fontSize: '18px', padding: '0 5px' }}>✕</button>
					)}
				</ListItemCard>
			)}
		/>
	);
};
export default PlayerSearchPage;
