import './documentTransition.css';

export function AnalysisStatus({ loading, error }: { loading: boolean; error: string }) {
  if (!loading && !error) return null;

  return (
    <div style={{ minWidth: 0, flex: '0 1 auto', blockSize: '1.5em', lineHeight: 1.5, fontSize: 12, overflow: 'auto', textAlign: 'start' }}>
      {error ? <div role="alert" style={{ color: '#c0392b' }}>{error}</div> : (
        <div role="status" className="delayed-status">분석 계산 중...</div>
      )}
    </div>
  );
}
