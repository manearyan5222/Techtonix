import React, { useState } from 'react';
import {
  ThumbsUp,
  CheckCircle2,
  AlertTriangle,
  Flag,
  Check,
  Share2,
  Lock,
  Sparkles,
} from 'lucide-react';
import { votePost, validatePost, resolvePost } from '../lib/api.js';

export const ValidationActions = ({ post, onPostUpdated, onOpenReportModal }) => {
  const [loadingAction, setLoadingAction] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const isResolved = post.status === 'resolved';
  const isAuthor = post.author?.isCurrentUser;

  const handleVote = async () => {
    setLoadingAction('vote');
    try {
      const res = await votePost(post.id);
      onPostUpdated?.(res.data);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleValidation = async (status) => {
    setLoadingAction(`valid-${status}`);
    try {
      const res = await validatePost(post.id, status);
      onPostUpdated?.(res.data);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleResolve = async () => {
    if (window.confirm('Are you sure you want to mark this signal as resolved?')) {
      setLoadingAction('resolve');
      try {
        const res = await resolvePost(post.id);
        onPostUpdated?.(res.data);
      } finally {
        setLoadingAction(null);
      }
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div
      className="card"
      style={{
        padding: '24px',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-card)',
        marginBottom: '28px',
      }}
    >
      {/* Community Consensus Visual Indicator */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: '16px',
          borderBottom: '1px solid var(--border-subtle)',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                fontSize: '0.825rem',
                fontWeight: 700,
                color: 'var(--text-primary)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Community Verification
            </span>
            <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
              Consensus Score:{' '}
              {Math.round(
                ((post.validations?.validCount || 0) /
                  Math.max(
                    1,
                    (post.validations?.validCount || 0) + (post.validations?.outdatedCount || 0)
                  )) *
                  100
              )}
              %
            </span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
            {post.validations?.validCount > 0 ? (
              <span style={{ color: 'var(--emerald)', fontWeight: 600 }}>
                ✓ {post.validations.validCount}{' '}
                {post.validations.validCount === 1 ? 'person' : 'people'} marked this as still valid
              </span>
            ) : (
              'Be the first community member to verify this signal.'
            )}
          </p>
        </div>

        {/* Share Button */}
        <button onClick={handleShare} className="btn btn-secondary btn-sm" title="Share link">
          {copiedLink ? <Check size={14} color="var(--emerald)" /> : <Share2 size={14} />}
          <span>{copiedLink ? 'Link Copied' : 'Share'}</span>
        </button>
      </div>

      {/* Action Buttons Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* Helpful / Upvote Button */}
          <button
            onClick={handleVote}
            disabled={loadingAction === 'vote'}
            className={`btn btn-sm ${post.userUpvoted ? 'btn-primary' : 'btn-secondary'}`}
            id="btn-upvote"
          >
            <ThumbsUp size={14} />
            <span>Helpful ({post.upvotes})</span>
          </button>

          {/* Still Valid Button */}
          <button
            onClick={() => handleValidation('still_valid')}
            disabled={loadingAction?.startsWith('valid-') || isResolved}
            className={`btn btn-sm ${post.validations?.userVoted === 'valid' ? 'btn-primary' : 'btn-secondary'}`}
            style={{
              backgroundColor:
                post.validations?.userVoted === 'valid' ? 'var(--emerald)' : undefined,
              borderColor: post.validations?.userVoted === 'valid' ? 'var(--emerald)' : undefined,
            }}
            id="btn-still-valid"
          >
            <CheckCircle2 size={14} />
            <span>Still Valid ({post.validations?.validCount || 0})</span>
          </button>

          {/* Outdated Button */}
          <button
            onClick={() => handleValidation('outdated')}
            disabled={loadingAction?.startsWith('valid-') || isResolved}
            className={`btn btn-sm ${post.validations?.userVoted === 'outdated' ? 'btn-primary' : 'btn-secondary'}`}
            style={{
              backgroundColor:
                post.validations?.userVoted === 'outdated' ? 'var(--rose)' : undefined,
              borderColor: post.validations?.userVoted === 'outdated' ? 'var(--rose)' : undefined,
            }}
            id="btn-outdated"
          >
            <AlertTriangle size={14} />
            <span>Outdated ({post.validations?.outdatedCount || 0})</span>
          </button>
        </div>

        {/* Right Author or Report Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isAuthor && !isResolved && (
            <button
              onClick={handleResolve}
              disabled={loadingAction === 'resolve'}
              className="btn btn-sm"
              style={{
                backgroundColor: 'var(--emerald-bg)',
                color: 'var(--emerald-text)',
                border: '1px solid var(--emerald-border)',
                fontWeight: 700,
              }}
              id="btn-resolve-post"
            >
              <Check size={14} strokeWidth={2.5} />
              <span>Resolve Signal</span>
            </button>
          )}

          <button
            onClick={onOpenReportModal}
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--text-muted)' }}
            id="btn-report-post"
          >
            <Flag size={14} />
            <span>Report</span>
          </button>
        </div>
      </div>
    </div>
  );
};
