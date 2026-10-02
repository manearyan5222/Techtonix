import React from 'react';
import { CheckCircle, AlertTriangle, ShieldCheck, Check, Clock } from 'lucide-react';

export const TrustBadge = ({ validations, status, urgency, size = 'md' }) => {
  if (status === 'resolved') {
    return (
      <span
        className="badge badge-neutral"
        style={{
          fontSize: size === 'sm' ? '0.7rem' : '0.75rem',
          backgroundColor: 'var(--bg-subtle)',
          color: 'var(--text-secondary)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <Check size={12} strokeWidth={2.5} />
        <span>Resolved</span>
      </span>
    );
  }

  const validCount = validations?.validCount || 0;
  const outdatedCount = validations?.outdatedCount || 0;

  if (outdatedCount > 2 && outdatedCount > validCount) {
    return (
      <span
        className="badge badge-issues"
        style={{ fontSize: size === 'sm' ? '0.7rem' : '0.75rem' }}
      >
        <AlertTriangle size={12} />
        <span>May Be Outdated</span>
      </span>
    );
  }

  if (validCount >= 10) {
    return (
      <span
        className="badge badge-announcements"
        style={{ fontSize: size === 'sm' ? '0.7rem' : '0.75rem' }}
      >
        <ShieldCheck size={13} strokeWidth={2.5} />
        <span>Community Validated ({validCount})</span>
      </span>
    );
  }

  if (validCount >= 1) {
    return (
      <span
        className="badge"
        style={{
          fontSize: size === 'sm' ? '0.7rem' : '0.75rem',
          backgroundColor: 'var(--bg-subtle)',
          color: 'var(--emerald)',
          border: '1px solid var(--emerald-border)',
        }}
      >
        <CheckCircle size={12} />
        <span>Verified Active ({validCount})</span>
      </span>
    );
  }

  return (
    <span
      className="badge badge-neutral"
      style={{ fontSize: size === 'sm' ? '0.7rem' : '0.75rem' }}
    >
      <Clock size={12} />
      <span>New Signal</span>
    </span>
  );
};
