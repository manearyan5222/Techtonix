import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { voteOnPost, checkValidity, resolvePost, reportPost } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ThumbsUp, CheckCircle, AlertTriangle, Clock, MapPin, Check } from 'lucide-react';

export const PostCard = ({ post, onRefresh }) => {
  const { user } = useAuth();
  const [loadingAction, setLoadingAction] = useState(false);

  const isAuthor = user && user.id === post.author_id;

  const handleVote = async (e) => {
    e.preventDefault();
    if (!user) return alert('Please login to upvote');
    setLoadingAction(true);
    await voteOnPost(post.id, 'up');
    setLoadingAction(false);
    onRefresh && onRefresh();
  };

  const handleValidity = async (e, status) => {
    e.preventDefault();
    if (!user) return alert('Please login to verify validity');
    setLoadingAction(true);
    await checkValidity(post.id, status);
    setLoadingAction(false);
    onRefresh && onRefresh();
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!isAuthor) return;
    if (confirm('Mark this post as resolved?')) {
      setLoadingAction(true);
      await resolvePost(post.id, 'Resolved by author');
      setLoadingAction(false);
      onRefresh && onRefresh();
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!user) return alert('Please login to report');
    if (confirm('Report this post as outdated or spam?')) {
      setLoadingAction(true);
      await reportPost(post.id, 'Reported by community member');
      setLoadingAction(false);
      onRefresh && onRefresh();
    }
  };

  // Status badge style
  const getBadgeClass = (status, category) => {
    if (category === 'emergency') return 'badge-emergency';
    if (status === 'resolved') return 'badge-resolved';
    if (status === 'expired') return 'badge-expired';
    return 'badge-active';
  };

  // Remaining hours format
  const getExpiryLabel = (expiresAt) => {
    const diffMs = new Date(expiresAt) - new Date();
    if (diffMs <= 0) return 'Expired';
    const hours = Math.ceil(diffMs / (1000 * 3600));
    if (hours > 24) return `${Math.ceil(hours / 24)}d left`;
    return `${hours}h left`;
  };

  return (
    <div
      className="glass-card card-hover"
      style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
    >
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '0.8rem',
          }}
        >
          <span className={`badge ${getBadgeClass(post.status, post.category)}`}>
            {post.category} • {post.status}
          </span>
          <span
            style={{
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            <Clock size={14} /> {getExpiryLabel(post.expires_at)}
          </span>
        </div>

        <h3
          style={{
            margin: '0.4rem 0 0.6rem 0',
            fontSize: '1.2rem',
            lineHeight: '1.35',
            fontWeight: '700',
          }}
        >
          <Link
            to={`/post/${post.id}`}
            style={{ textDecoration: 'none', color: 'var(--text-primary)' }}
          >
            {post.title}
          </Link>
        </h3>

        <p
          style={{
            fontSize: '0.925rem',
            color: 'var(--text-secondary)',
            margin: '0.4rem 0 1rem 0',
            lineHeight: '1.5',
          }}
        >
          {post.description.length > 130
            ? post.description.substring(0, 130) + '...'
            : post.description}
        </p>

        {post.location && (
          <div
            style={{
              fontSize: '0.825rem',
              color: 'var(--accent-primary)',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <MapPin size={15} /> {post.location}
          </div>
        )}

        {post.image_url && (
          <img
            src={post.image_url}
            alt={post.title}
            style={{
              width: '100%',
              height: '180px',
              objectFit: 'cover',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1rem',
              border: '1px solid var(--border-subtle)',
            }}
          />
        )}
      </div>

      <div>
        <hr
          style={{ margin: '1rem 0 0.8rem 0', borderColor: 'var(--border-subtle)', opacity: 0.5 }}
        />

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={handleVote}
              disabled={loadingAction}
              className="btn btn-secondary btn-sm"
            >
              <ThumbsUp size={14} /> {post.net_votes || post.upvotes_count || 0}
            </button>

            <button
              onClick={(e) => handleValidity(e, 'still_valid')}
              disabled={loadingAction}
              className="btn btn-secondary btn-sm"
              title="Confirm still valid"
            >
              <CheckCircle size={14} color="var(--emerald-text)" /> Valid (
              {post.still_valid_count || 0})
            </button>

            <button
              onClick={handleReport}
              disabled={loadingAction}
              className="btn btn-secondary btn-sm"
              style={{ color: 'var(--rose-text)' }}
              title="Report outdated"
            >
              <AlertTriangle size={14} />
            </button>
          </div>

          {isAuthor && post.status === 'active' && (
            <button
              onClick={handleResolve}
              disabled={loadingAction}
              className="btn btn-primary btn-sm"
              style={{ background: 'var(--emerald)', borderColor: 'var(--emerald)' }}
            >
              <Check size={14} /> Resolve
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
