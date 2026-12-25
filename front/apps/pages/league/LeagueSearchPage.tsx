import { YearlyLeague } from '@packages/sit-val/types/Database';
import { Div } from '@shared/bridges/UIBridge';

import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { DataManagementView } from '../../common/components/DataManagementView';
import { ListItemCard } from '../../common/components/ListItemCard';

import { db } from '../../services/db';

const LeagueSearchPage: React.FC<{ onSelect?: (id: string) => void; onClose?: () => void; onCreate?: () => void }> = ({ onSelect, onClose, onCreate }) => {
	const navigate = useNavigate();
	const [leagues, setLeagues] = useState<YearlyLeague[]>(db.getSyncCache('yearlyLeagues_league-kbo') || []);
	const [isLoading, setIsLoading] = useState(leagues.length === 0);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	const loadLeagues = useCallback(async () => {
		try {
			setIsLoading(true);
			setErrorMessage(null);
			const data = await db.getYearlyLeagues('league-kbo');
			setLeagues(data);
		} catch (e) {
			console.error("데이터 로드 실패:", e);
			setErrorMessage(e instanceof Error ? e.message : '리그 데이터를 읽는 중 알 수 없는 오류가 발생했습니다.');
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		loadLeagues();
	}, [loadLeagues]);

	const handleDeleteLeague = async (id: string) => {
		if (window.confirm('정말로 이 리그를 삭제하시겠습니까?')) {
			try {
				await db.deleteYearlyLeague(id);
				await loadLeagues(); // 목록 새로고침
			} catch (error: any) {
				alert(`삭제 실패: ${error.message}`);
			}
		}
	};

	return (
		<DataManagementView<YearlyLeague>
			title="리그"
			items={leagues}
			createPath="/league"
			isLoading={isLoading}
			errorMessage={errorMessage}
			onDeleteItem={handleDeleteLeague}
			compact={!!onSelect}
			onClose={onClose}
			onCreate={onCreate}
			renderItem={(l, isCreator, onDelete) => (
				<ListItemCard keyboardSelectable={!!onSelect} onClick={() => onSelect ? onSelect(l.id) : navigate(`/league?id=${encodeURIComponent(l.id)}`)} style={onSelect ? { width: '100%', boxSizing: 'border-box', backgroundColor: 'transparent', border: 'none', borderRadius: 0, borderBottom: '1px solid var(--panel-surface)', height: '100%', minWidth: 0, overflow: 'hidden', padding: '0 4px', transform: 'none', boxShadow: 'none' } : undefined}>
					<Div style={{ display: 'flex', alignItems: 'center', minWidth: 0, gap: '12px' }}>
						<Div style={{ backgroundColor: 'var(--panel-surface)', flexShrink: 0, padding: '4px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', color: 'var(--panel-primary)' }}>{l.year}</Div>
						<span style={{ fontSize: '16px', fontWeight: 600, color: 'var(--panel-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.leagueId}</span>
					</Div>
					<Div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
						{!onSelect && <span style={{ fontSize: '12px', color: 'var(--panel-text)', opacity: 0.4 }}>{l.id}</span>}
						{isCreator && (
							<button onClick={(e) => { e.stopPropagation(); onDelete(l.id); }} style={{ background: 'none', border: 'none', color: 'red', cursor: 'pointer', fontSize: '18px', padding: '0 5px' }}>✕</button>
						)}
					</Div>
				</ListItemCard>
			)}
		/>
	);
};
export default LeagueSearchPage;
