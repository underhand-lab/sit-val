export function AnalysisStatus({ loading, error }: { loading: boolean; error: string }) {
  return (
    <div style={{ flex: '0 0 auto', blockSize: '1.5em', lineHeight: 1.5, overflow: 'auto' }}>
      {error ? <div role="alert" style={{ color: '#c0392b' }}>{error}</div> : (
        <div role="status">{loading ? '분석 계산 중...' : ''}</div>
      )}
    </div>
  );
}
