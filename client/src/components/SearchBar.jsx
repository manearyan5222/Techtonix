import React from 'react';
import { Search, X, MapPin } from 'lucide-react';

export const SearchBar = ({
  value,
  onChange,
  placeholder = 'Search your community...',
  onClear,
}) => {
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: '720px',
        margin: '0 auto',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-strong)',
          borderRadius: 'var(--radius-xl)',
          padding: '6px 14px',
          boxShadow: 'var(--shadow-sm)',
          transition: 'all 0.2s ease',
        }}
        className="search-bar-container"
      >
        <Search
          size={18}
          style={{
            color: 'var(--text-muted)',
            marginLeft: '6px',
            marginRight: '10px',
            flexShrink: 0,
          }}
        />

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            fontSize: '1rem',
            fontFamily: 'var(--font-sans)',
            color: 'var(--text-primary)',
            backgroundColor: 'transparent',
            padding: '10px 0',
          }}
          id="community-search-input"
        />

        {value && (
          <button
            type="button"
            onClick={onClear}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title="Clear search"
          >
            <X size={16} />
          </button>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            backgroundColor: 'var(--bg-subtle)',
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--border-subtle)',
            fontSize: '0.78rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            marginLeft: '8px',
            flexShrink: 0,
          }}
          className="search-location-chip"
        >
          <MapPin size={13} color="var(--accent-primary)" />
          <span>Local Area</span>
        </div>
      </div>
    </div>
  );
};
