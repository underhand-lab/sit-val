import React from 'react';
import './documentTransition.css';
import { Div } from '@shared/bridges/UIBridge';

interface StatusMessageProps {
  title: string;
  description?: string;
  tone?: 'default' | 'error';
  /** 잠깐이면 끝나는 안내라 조금 기다렸다가 표시한다. */
  isDelayed?: boolean;
}

export const StatusMessage: React.FC<StatusMessageProps> = ({ title, description, tone = 'default', isDelayed = false }) => {
  const color = tone === 'error' ? '#c0392b' : 'var(--panel-text)';

  return (
    <Div className={isDelayed ? 'delayed-status' : undefined} style={{ padding: '40px 20px', textAlign: 'center', color }}>
      <Div style={{ fontSize: '16px', fontWeight: 600, marginBottom: description ? '8px' : 0 }}>{title}</Div>
      {description ? <Div style={{ fontSize: '13px', opacity: 0.7 }}>{description}</Div> : null}
    </Div>
  );
};
