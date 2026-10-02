import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchUsageStats } from '../lib/api';
import { Link } from 'react-router-dom';
import {
  MessageSquare,
  FileText,
  Radio,
  Share2,
  Sparkles,
  Zap,
  ShieldCheck,
  Cpu,
  User,
  Activity,
  ArrowUpRight,
} from 'lucide-react';

export const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    chatMessages: 0,
    documentsAnalyzed: 0,
    transcriptions: 0,
    communityPosts: 0,
    totalTokensEstimated: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchUsageStats()
        .then((res) => {
          if (res.success && res.usage) {
            setStats(res.usage);
          }
        })
        .catch((err) => console.warn('Usage fetch warning:', err))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user]);

  return (
    <div className="container" style={{ paddingBottom: '60px' }}>
      <div style={{ marginBottom: '32px' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.85rem',
            color: 'var(--accent-primary)',
            fontWeight: 700,
            marginBottom: '8px',
          }}
        >
          <Activity size={16} /> SYSTEM & CITIZEN INTELLIGENCE
        </div>
        <h1 className="heading-xl" style={{ marginBottom: '8px' }}>
          Usage & AI <span className="text-gradient">Dashboard</span>
        </h1>
        <p className="body-lead">
          Real-time metrics for your AI conversations, document analyses, voice transcriptions, and
          civic signal verifications.
        </p>
      </div>

      {/* User Status Bar */}
      {user && (
        <div
          className="card"
          style={{
            padding: '20px 24px',
            marginBottom: '24px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                backgroundColor: 'var(--accent-primary-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent-primary)',
              }}
            >
              <User size={22} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                {user.user_metadata?.full_name || user.email?.split('@')[0] || 'Techtonix Citizen'}
              </div>
              <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                {user.email} • Role: <strong>{user.user_metadata?.role || 'Resident'}</strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <span
              style={{
                padding: '4px 12px',
                borderRadius: '9999px',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                color: '#10b981',
                fontSize: '0.8rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <ShieldCheck size={14} /> Trust Score: {user.user_metadata?.trust_score || 95}
            </span>
          </div>
        </div>
      )}

      {/* Key Metric Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '18px',
          marginBottom: '32px',
        }}
      >
        <div className="card" style={{ padding: '24px', backgroundColor: 'var(--bg-surface)' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px',
            }}
          >
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              AI Chat Messages
            </span>
            <div
              style={{
                padding: '8px',
                borderRadius: '10px',
                backgroundColor: 'rgba(0, 82, 255, 0.1)',
                color: 'var(--accent-primary)',
              }}
            >
              <MessageSquare size={18} />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            {stats.chatMessages}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Powered by Gemini 2.0 Flash
          </div>
        </div>

        <div className="card" style={{ padding: '24px', backgroundColor: 'var(--bg-surface)' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px',
            }}
          >
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Documents Analyzed
            </span>
            <div
              style={{
                padding: '8px',
                borderRadius: '10px',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                color: '#10b981',
              }}
            >
              <FileText size={18} />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            {stats.documentsAnalyzed}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            PDF, DOCX, CSV summaries & Q&A
          </div>
        </div>

        <div className="card" style={{ padding: '24px', backgroundColor: 'var(--bg-surface)' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px',
            }}
          >
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Speech Transcriptions
            </span>
            <div
              style={{
                padding: '8px',
                borderRadius: '10px',
                backgroundColor: 'rgba(245, 158, 11, 0.1)',
                color: '#f59e0b',
              }}
            >
              <Radio size={18} />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            {stats.transcriptions}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Audio & voice notes transcribed
          </div>
        </div>

        <div className="card" style={{ padding: '24px', backgroundColor: 'var(--bg-surface)' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px',
            }}
          >
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Civic Signals Posted
            </span>
            <div
              style={{
                padding: '8px',
                borderRadius: '10px',
                backgroundColor: 'rgba(139, 92, 246, 0.1)',
                color: '#8b5cf6',
              }}
            >
              <Share2 size={18} />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            {stats.communityPosts}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Verified on community feed
          </div>
        </div>
      </div>

      {/* Quick Launchpad & Health Status */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '24px',
        }}
      >
        {/* Launchpad */}
        <div className="card" style={{ padding: '28px', backgroundColor: 'var(--bg-surface)' }}>
          <h3
            style={{
              fontSize: '1.15rem',
              fontWeight: 700,
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Zap size={18} color="var(--accent-primary)" /> Quick Actions
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <Link
              to="/chat"
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MessageSquare size={16} color="var(--accent-primary)" /> Start AI Streaming Chat
              </span>
              <ArrowUpRight size={16} />
            </Link>

            <Link
              to="/analyze-doc"
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={16} color="#10b981" /> Analyze Document or Contract
              </span>
              <ArrowUpRight size={16} />
            </Link>

            <Link
              to="/transcribe"
              className="btn btn-secondary"
              style={{ justifyContent: 'space-between' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Radio size={16} color="#f59e0b" /> Transcribe Voice Recording
              </span>
              <ArrowUpRight size={16} />
            </Link>

            <Link
              to="/create"
              className="btn btn-primary"
              style={{ justifyContent: 'space-between' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={16} /> Publish Civic Signal
              </span>
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>

        {/* System Health */}
        <div className="card" style={{ padding: '28px', backgroundColor: 'var(--bg-surface)' }}>
          <h3
            style={{
              fontSize: '1.15rem',
              fontWeight: 700,
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Cpu size={18} color="var(--accent-primary)" /> Engine Status
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.9rem',
              }}
            >
              <span>Google Gemini AI</span>
              <span
                style={{
                  color: '#10b981',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                ● Active (gemini-2.0-flash)
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.9rem',
              }}
            >
              <span>Speech-to-Text Engine</span>
              <span
                style={{
                  color: '#10b981',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                ● Ready (Google Cloud / Gemini Audio)
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.9rem',
              }}
            >
              <span>PostgreSQL & RLS Auth</span>
              <span
                style={{
                  color: '#10b981',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                ● Connected (Supabase)
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.9rem',
              }}
            >
              <span>Vercel Serverless Gateway</span>
              <span
                style={{
                  color: '#10b981',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                ● Online (maxDuration 60s)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
