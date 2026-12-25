import type { PageToolOption } from '../../pages/types/pageTools';
import LeadoffVisualizer from '../lineup/components/LeadoffVisualizer';
import LineupBigInningVisualizer from '../lineup/components/LineupBigInningVisualizer';
import LineupRE24 from '../lineup/components/LineupRE24';
import { TeamEditor } from './TeamEditor';
import { TeamLineupInfo, TeamPlayers } from './TeamPanels';

export const TEAM_TOOLS: PageToolOption[] = [
  { type: 'team-lineup-info', name: '라인업 정보', Component: TeamLineupInfo },
  { type: 'team-players', name: '선수', Component: TeamPlayers },
  { type: 'lineup-re24', name: '팀 RE24', Component: LineupRE24 },
  { type: 'lineup-leadoff', name: '선두타자 분석', Component: LeadoffVisualizer },
  { type: 'lineup-big-inning', name: '득점 확률', Component: LineupBigInningVisualizer },
];
export const TEAM_EDITOR_TOOL: PageToolOption = { type: 'team-editor', name: '팀 편집', Component: TeamEditor };
