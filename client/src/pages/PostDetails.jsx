import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchPostById, voteOnPost, checkValidity, resolvePost, reportPost } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft,
  Clock,
  MapPin,
  ThumbsUp,
  CheckCircle,
  AlertTriangle,
  ShieldCheck,
  Check,
} from 'lucide-react';

export const PostDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadPost = async () => {
    setLoading(true);
    try {
      const res = await fetchPostById(id);
      if (res.success) {
        setPost(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPost();
  }, [id]);

  if (loading)
    return <p style={{ textAlign: 'center', padding: '3rem 0' }}>Loading post details...</p>;
  if (!post) return <p style={{ textAlign: 'center', padding: '3rem 0' }}>Post not found.</p>;

  const isAuthor = user && user.id === post.author_id;

  return (
    <div style={{ maxWidth: '750px', margin: '0 auto' }}>
      <button
        onClick={() => navigate('/')}
        className="outline secondary"
        style={{ width: 'auto', marginBottom: '1rem' }}
      >
        <ArrowLeft size={16} /> Back to Feed
      </button>

      <div className="card">
        <div className="flex-between">
          <span className="badge badge-active">{post.category}</span>
          <span
            style={{
              fontSize: '0.85rem',
              color: '#64748b',
              display: 'flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            <Clock size={15} /> Expires: {new Date(post.expires_at).toLocaleString()}
          </span>
        </div>

        <h1 style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>{post.title}</h1>

        <div
          style={{
            display: 'flex',
            gap: '1.5rem',
            color: '#64748b',
            fontSize: '0.9rem',
            marginBottom: '1.2rem',
          }}
        >
          <span>👤 Posted by: {post.author?.name || 'Community Member'}</span>
          {post.location && (
            <span>
              <MapPin size={15} /> {post.location}
            </span>
          )}
          <span>
            <ShieldCheck size={15} /> Urgency: <strong>{post.urgency}</strong>
          </span>
        </div>

        {post.image_url && (
          <img
            src={post.image_url}
            alt={post.title}
            style={{
              width: '100%',
              maxHeight: '350px',
              objectFit: 'cover',
              borderRadius: '8px',
              marginBottom: '1.2rem',
            }}
          />
        )}

        <div
          style={{
            whiteSpace: 'pre-wrap',
            lineHeight: '1.6',
            fontSize: '1rem',
            marginBottom: '1.5rem',
          }}
        >
          {post.description}
        </div>

        {post.tags && post.tags.length > 0 && (
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
            {post.tags.map((tag, idx) => (
              <span
                key={idx}
                style={{
                  background: '#f1f5f9',
                  color: '#475569',
                  padding: '0.2rem 0.6rem',
                  borderRadius: '12px',
                  fontSize: '0.8rem',
                }}
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <hr />

        <div className="flex-between">
          <div style={{ display: 'flex', gap: '0.8rem' }}>
            <button
              onClick={() => voteOnPost(post.id, 'up').then(loadPost)}
              className="outline secondary"
            >
              <ThumbsUp size={16} /> Helpful Upvote
            </button>
            <button
              onClick={() => checkValidity(post.id, 'still_valid').then(loadPost)}
              className="outline secondary"
            >
              <CheckCircle size={16} /> Still Valid
            </button>
            <button
              onClick={() => reportPost(post.id, 'Outdated').then(loadPost)}
              className="outline secondary"
              style={{ color: '#dc2626' }}
            >
              <AlertTriangle size={16} /> Report Outdated
            </button>
          </div>

          {isAuthor && post.status === 'active' && (
            <button
              onClick={() => resolvePost(post.id, 'Resolved by author').then(loadPost)}
              className="primary"
              style={{ background: '#16a34a' }}
            >
              <Check size={16} /> Mark Resolved
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
