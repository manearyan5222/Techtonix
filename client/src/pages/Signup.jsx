import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Radio, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';

export const Signup = () => {
  const navigate = useNavigate();
  const { signup, loginAsDemo, loading, error } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await signup(name, email, password);
    if (res.success) {
      showToast('Account created successfully! Welcome to Techtonix.', 'success');
      navigate('/');
    }
  };

  const handleDemoLogin = () => {
    loginAsDemo();
    showToast('Signed in as Demo Community Member', 'success');
    navigate('/');
  };

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 68px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 24px',
      }}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: '960px',
          overflow: 'hidden',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          boxShadow: 'var(--shadow-lg)',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-card)',
        }}
      >
        {/* LEFT: Brand Storytelling */}
        <div
          style={{
            padding: '48px 40px',
            backgroundColor: '#0f172a',
            color: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            position: 'relative',
            overflow: 'hidden',
            backgroundImage:
              'radial-gradient(circle at 100% 0%, rgba(0, 82, 255, 0.25) 0%, transparent 60%)',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '24px',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--accent-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Radio size={20} color="#fff" />
              </div>
              <span
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  color: '#fff',
                }}
              >
                TECHTONIX
              </span>
            </div>

            <h2
              style={{
                fontSize: '2rem',
                fontWeight: 800,
                lineHeight: 1.2,
                letterSpacing: '-0.03em',
                marginBottom: '16px',
                color: '#ffffff',
              }}
            >
              Join the verified community network.
            </h2>

            <p
              style={{
                color: '#94a3b8',
                fontSize: '0.95rem',
                lineHeight: 1.6,
                marginBottom: '32px',
              }}
            >
              Publish signals, track lost items, validate local alerts, and collaborate with
              neighbors to keep your city informed.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {[
                'Instant reputation score based on validation accuracy',
                'AI assistant structures your natural language posts',
                'Zero spam: Community-verified moderation',
              ].map((item, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '0.875rem',
                    color: '#cbd5e1',
                  }}
                >
                  <CheckCircle2 size={16} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              marginTop: '36px',
              paddingTop: '20px',
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              fontSize: '0.78rem',
              color: '#64748b',
            }}
          >
            Built for Hackathon 2026 • Frontend Ready
          </div>
        </div>

        {/* RIGHT: Registration Form */}
        <div
          style={{
            padding: '48px 40px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <div style={{ marginBottom: '24px' }}>
            <h3 className="heading-md" style={{ marginBottom: '6px' }}>
              Create an account
            </h3>
            <p className="body-muted" style={{ margin: 0 }}>
              Join Techtonix to publish and validate signals.
            </p>
          </div>

          {error && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--rose-bg)',
                color: 'var(--rose-text)',
                border: '1px solid var(--rose-border)',
                fontSize: '0.85rem',
                marginBottom: '16px',
              }}
            >
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}
          >
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  marginBottom: '6px',
                  color: 'var(--text-secondary)',
                }}
              >
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivers"
                className="input-control"
                id="signup-name-input"
              />
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  marginBottom: '6px',
                  color: 'var(--text-secondary)',
                }}
              >
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@community.dev"
                className="input-control"
                id="signup-email-input"
              />
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  marginBottom: '6px',
                  color: 'var(--text-secondary)',
                }}
              >
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="input-control"
                id="signup-password-input"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: '4px' }}
              id="btn-signup-submit"
            >
              <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
              <ArrowRight size={16} />
            </button>
          </form>

          {/* Quick Demo Access */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              margin: '4px 0 14px',
              color: 'var(--text-muted)',
              fontSize: '0.78rem',
            }}
          >
            <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-subtle)' }} />
            <span>OR INSTANT ACCESS</span>
            <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-subtle)' }} />
          </div>

          <button
            type="button"
            onClick={handleDemoLogin}
            className="btn btn-secondary"
            style={{ width: '100%', marginBottom: '12px' }}
          >
            <Sparkles size={16} color="var(--accent-primary)" />
            <span>Try as Demo Citizen</span>
          </button>

          <div
            style={{
              textAlign: 'center',
              fontSize: '0.85rem',
              color: 'var(--text-muted)',
              marginTop: '8px',
            }}
          >
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
