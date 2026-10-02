import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { Sparkles, LogIn, ArrowRight } from 'lucide-react';

export const Login = () => {
  const { login, signup, loginWithGoogle, loginAsDemo } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/';
  const { showToast } = useToast();

  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (isSignup) {
      const res = await signup(name, email, password);
      if (res.success) {
        showToast('Account created successfully! Welcome to Techtonix.', 'success');
        navigate(redirectPath);
      } else {
        setError(res.error);
      }
    } else {
      const res = await login(email, password);
      if (res.success) {
        showToast('Welcome back to Techtonix!', 'success');
        navigate(redirectPath);
      } else {
        setError(res.error);
      }
    }
    setLoading(false);
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    const res = await loginWithGoogle();
    if (!res.success) {
      showToast(res.error || 'Google login failed', 'error');
    }
    setLoading(false);
  };

  const handleDemoAccess = () => {
    loginAsDemo();
    showToast('Signed in as Demo Community Member', 'success');
    navigate(redirectPath);
  };

  return (
    <div style={{ maxWidth: '440px', margin: '2.5rem auto', padding: '32px' }} className="card">
      <div style={{ textAlign: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '6px' }}>
          {isSignup ? 'Join Techtonix' : 'Welcome Back'}
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          {isSignup
            ? 'Create an account to publish signals, chat with AI, and analyze documents'
            : 'Sign in to access AI features and community moderation'}
        </p>
      </div>

      {error && (
        <div
          style={{
            background: 'var(--rose-bg, #fee2e2)',
            color: 'var(--rose-text, #991b1b)',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '0.85rem',
            marginBottom: '16px',
            border: '1px solid var(--rose-border, #fca5a5)',
          }}
        >
          {error}
        </div>
      )}

      {/* Google OAuth Button */}
      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading}
        className="btn btn-secondary"
        style={{
          width: '100%',
          marginBottom: '14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
          />
        </svg>
        <span>Continue with Google</span>
      </button>

      {/* 1-Click Demo Button */}
      <button
        type="button"
        onClick={handleDemoAccess}
        className="btn btn-secondary"
        style={{
          width: '100%',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
        }}
      >
        <Sparkles size={16} color="var(--accent-primary)" />
        <span>1-Click Instant Demo Login</span>
      </button>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          color: 'var(--text-muted)',
          fontSize: '0.78rem',
          marginBottom: '16px',
        }}
      >
        <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-subtle)' }} />
        <span>OR EMAIL & PASSWORD</span>
        <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-subtle)' }} />
      </div>

      <form
        onSubmit={handleSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
      >
        {isSignup && (
          <div>
            <label
              style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: '4px' }}
            >
              Full Name
            </label>
            <input
              type="text"
              placeholder="Alex Rivers"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="input-control"
            />
          </div>
        )}

        <div>
          <label
            style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: '4px' }}
          >
            Email Address
          </label>
          <input
            type="email"
            placeholder="citizen@techtonix.dev"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="input-control"
          />
        </div>

        <div>
          <label
            style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: '4px' }}
          >
            Password
          </label>
          <input
            type="password"
            placeholder="••••••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="input-control"
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={loading}
          style={{ width: '100%', marginTop: '6px' }}
        >
          {loading ? 'Please wait...' : isSignup ? 'Create Account' : 'Sign In'}
        </button>
      </form>

      <div style={{ textAlign: 'center', marginTop: '16px', fontSize: '0.85rem' }}>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setIsSignup(!isSignup)}
        >
          {isSignup ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
        </button>
      </div>
    </div>
  );
};
