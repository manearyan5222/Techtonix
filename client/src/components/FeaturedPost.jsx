import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, MapPin, ArrowRight, ShieldCheck, ThumbsUp } from 'lucide-react';
import { TrustBadge } from './TrustBadge.jsx';

export const FeaturedPost = ({ post }) => {
  return (
    <Link
      to={`/post/${post.id}`}
      className="card card-hover"
      style={{
        padding: '28px',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-strong)',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        textDecoration: 'none',
        background: 'linear-gradient(180deg, #ffffff 0%, #fafafa 100%)',
      }}
      id={`featured-${post.id}`}
    >
      <div>
        {/* Editorial Eyebrow */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '0.725rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--accent-primary)',
            }}
          >
            <Sparkles size={13} />
            <span>High Community Impact</span>
          </span>

          <TrustBadge validations={post.validations} status={post.status} size="sm" />
        </div>

        {/* Title */}
        <h3
          style={{
            fontSize: '1.3rem',
            fontWeight: 800,
            lineHeight: 1.3,
            color: 'var(--text-primary)',
            marginBottom: '10px',
            letterSpacing: '-0.02em',
          }}
        >
          {post.title}
        </h3>

        {/* Description */}
        <p
          style={{
            fontSize: '0.925rem',
            color: 'var(--text-secondary)',
            lineHeight: 1.6,
            marginBottom: '20px',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {post.description}
        </p>
      </div>

      {/* Footer Info */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: '16px',
          borderTop: '1px solid var(--border-subtle)',
          fontSize: '0.85rem',
          color: 'var(--text-secondary)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <MapPin size={15} color="var(--accent-primary)" />
          <span style={{ fontWeight: 600 }}>{post.location}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              color: 'var(--text-muted)',
              fontSize: '0.8rem',
            }}
          >
            <ThumbsUp size={13} />
            <span>{post.upvotes} helpful</span>
          </span>
          <span
            style={{
              color: 'var(--accent-primary)',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <span>Read signal</span>
            <ArrowRight size={14} />
          </span>
        </div>
      </div>
    </Link>
  );
};
