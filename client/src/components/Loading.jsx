import React from 'react';

export const Loading = ({ count = 3, type = 'card' }) => {
  if (type === 'spinner') {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '60px 20px',
        }}
      >
        <div
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            border: '3px solid var(--border-subtle)',
            borderTopColor: 'var(--accent-primary)',
            animation: 'spin 0.8s linear infinite',
          }}
        />
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
        gap: '20px',
      }}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="card"
          style={{
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div className="skeleton" style={{ width: '90px', height: '22px' }} />
            <div className="skeleton" style={{ width: '110px', height: '22px' }} />
          </div>
          <div className="skeleton" style={{ width: '80%', height: '24px' }} />
          <div className="skeleton" style={{ width: '100%', height: '16px' }} />
          <div className="skeleton" style={{ width: '65%', height: '16px' }} />
          <div
            style={{
              paddingTop: '12px',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <div className="skeleton" style={{ width: '120px', height: '16px' }} />
            <div className="skeleton" style={{ width: '70px', height: '16px' }} />
          </div>
        </div>
      ))}
    </div>
  );
};
