import React from 'react';
import { Link } from 'react-router-dom';
import { Radio, Plus, SearchX } from 'lucide-react';

export const EmptyState = ({
  title = 'No community signals yet.',
  description = 'Be the first person to share something useful — from a lost item to an urgent notice or local opportunity.',
  actionLabel = 'Create New Signal',
  actionLink = '/create',
  icon: Icon = Radio,
  onAction,
}) => {
  return (
    <div
      className="card"
      style={{
        padding: '64px 32px',
        textAlign: 'center',
        backgroundColor: 'var(--bg-surface)',
        border: '1px dashed var(--border-strong)',
        maxWidth: '560px',
        margin: '40px auto',
      }}
    >
      <div
        style={{
          width: '56px',
          height: '56px',
          borderRadius: '16px',
          backgroundColor: 'var(--bg-subtle)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-muted)',
          marginBottom: '20px',
        }}
      >
        <Icon size={26} />
      </div>

      <h3
        style={{
          fontSize: '1.25rem',
          fontWeight: 700,
          color: 'var(--text-primary)',
          marginBottom: '8px',
        }}
      >
        {title}
      </h3>

      <p
        style={{
          fontSize: '0.925rem',
          color: 'var(--text-secondary)',
          lineHeight: 1.55,
          maxWidth: '420px',
          margin: '0 auto 24px',
        }}
      >
        {description}
      </p>

      {onAction ? (
        <button onClick={onAction} className="btn btn-primary" id="btn-empty-action">
          <Plus size={16} />
          <span>{actionLabel}</span>
        </button>
      ) : (
        <Link to={actionLink} className="btn btn-primary" id="btn-empty-link">
          <Plus size={16} />
          <span>{actionLabel}</span>
        </Link>
      )}
    </div>
  );
};
