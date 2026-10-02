import React, { useEffect, useState } from 'react';
import { fetchPosts } from '../lib/api';
import { CategoryFilter } from '../components/CategoryFilter';
import { PostCard } from '../components/PostCard';
import { Search, Sparkles, ShieldCheck, Zap, MapPin, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Home = () => {
  const [posts, setPosts] = useState([]);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const res = await fetchPosts(category, search);
      if (res.success) {
        setPosts(res.data);
      }
    } catch (err) {
      console.error('Failed to load posts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, [category]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadPosts();
  };

  return (
    <div className="container" style={{ paddingBottom: '4rem' }}>
      {/* Hero Section - One Page Love Style */}
      <div
        style={{
          textAlign: 'center',
          padding: '3rem 1rem 2.5rem 1rem',
          maxWidth: '900px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <div className="hero-badge">
          <Sparkles size={14} /> Powered by Gemini 2.0 Flash AI & Supabase
        </div>

        <h1 className="heading-xl" style={{ marginBottom: '1rem', letterSpacing: '-0.03em' }}>
          Community Intelligence, <br />
          <span className="text-gradient">Verified in Real-Time.</span>
        </h1>

        <p className="body-lead" style={{ maxWidth: '680px', marginBottom: '2rem' }}>
          Discover, report, and validate local updates, emergencies, lost items, and opportunities
          with instant voice & multimodal AI structuring.
        </p>

        {/* Quick Stat Bar */}
        <div
          style={{
            display: 'flex',
            gap: '2rem',
            justifyContent: 'center',
            flexWrap: 'wrap',
            marginBottom: '2.5rem',
            padding: '0.8rem 1.8rem',
            background: 'var(--bg-surface)',
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--border-subtle)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}
          >
            <Zap size={16} color="var(--accent-primary)" />
            <span>
              <strong>&lt; 2s</strong> AI Structuring
            </span>
          </div>
          <div
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}
          >
            <ShieldCheck size={16} color="var(--emerald-text)" />
            <span>
              <strong>100%</strong> Community Verified
            </span>
          </div>
          <div
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}
          >
            <MapPin size={16} color="var(--purple-text)" />
            <span>
              <strong>Live</strong> Geo-Tagged Feed
            </span>
          </div>
        </div>

        {/* Search Bar & Action CTA */}
        <div
          style={{
            width: '100%',
            maxWidth: '640px',
            display: 'flex',
            flexColumn: 'column',
            gap: '1rem',
          }}
        >
          <form
            onSubmit={handleSearchSubmit}
            style={{ display: 'flex', width: '100%', gap: '0.5rem' }}
          >
            <div style={{ position: 'relative', flex: 1 }}>
              <input
                type="search"
                className="input-control"
                placeholder="Search keywords (e.g. library, internship, water leak)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '2.8rem' }}
              />
              <Search
                size={18}
                color="var(--text-muted)"
                style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                }}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Search
            </button>
          </form>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div style={{ marginBottom: '1.5rem' }}>
        <CategoryFilter selected={category} onSelect={setCategory} />
      </div>

      {/* Feed Posts */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
          <div className="animate-pulse-subtle" style={{ fontSize: '1.1rem' }}>
            ⚡ Loading live community signals...
          </div>
        </div>
      ) : posts.length === 0 ? (
        <div
          className="glass-card"
          style={{
            textAlign: 'center',
            padding: '3.5rem 2rem',
            maxWidth: '500px',
            margin: '2rem auto',
          }}
        >
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '1.05rem' }}>
            No active signals found in this category.
          </p>
          <Link to="/create" className="btn btn-primary">
            <PlusCircle size={18} /> Be the first to post
          </Link>
        </div>
      ) : (
        <div className="grid-feed">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} onRefresh={loadPosts} />
          ))}
        </div>
      )}
    </div>
  );
};
