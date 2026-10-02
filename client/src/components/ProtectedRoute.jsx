import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Lock, LogIn, Sparkles } from 'lucide-react';

export const ProtectedRoute = ({ children }) => {
  const { user, loginAsDemo } = useAuth();
  const location = useLocation();

  if (!user) {
    return (
      <div className="container" style={{ padding: '80px 24px' }}>
        <div
          className="card"
          style={{
            maxWidth: '520px',
            margin: '0 auto',
            padding: '48px 36px',
            textAlign: 'center',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-card)',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '16px',
              backgroundColor: 'var(--accent-primary-subtle)',
              border: '1px solid var(--accent-primary-border)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-primary)',
              marginBottom: '20px',
            }}
          >
            <Lock size={24} />
          </div>

          <h2
            style={{
              fontSize: '1.5rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
              marginBottom: '8px',
              letterSpacing: '-0.02em',
            }}
          >
            Authentication Required
          </h2>
          <p
            style={{
              fontSize: '0.925rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.55,
              marginBottom: '28px',
            }}
          >
            Please sign in to publish signals, validate reports, or access author controls on
            Techtonix.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <Link
              to={`/login?redirect=${encodeURIComponent(location.pathname)}`}
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              id="protected-login-btn"
            >
              <LogIn size={18} />
              <span>Sign In to Continue</span>
            </Link>

            <button
              onClick={loginAsDemo}
              className="btn btn-secondary"
              style={{ width: '100%' }}
              id="protected-demo-login-btn"
            >
              <Sparkles size={16} color="var(--accent-primary)" />
              <span>Continue as Demo Citizen (1-Click)</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children;
};
