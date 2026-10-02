import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from './ThemeToggle';
import {
  Sparkles,
  Compass,
  MessageSquare,
  FileText,
  Radio,
  BarChart3,
  PlusCircle,
  LogIn,
  LogOut,
  Shield,
  User,
} from 'lucide-react';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        backgroundColor: 'var(--navbar-bg, rgba(13, 17, 23, 0.85))',
        borderBottom: '1px solid var(--border-subtle)',
        padding: '0.75rem 0',
        marginBottom: '1.5rem',
      }}
    >
      <div
        className="container"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
      >
        {/* Brand Logo */}
        <Link
          to="/"
          style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.6rem' }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background:
                'var(--accent-gradient, linear-gradient(135deg, #0052ff 0%, #7928ca 100%))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 16px rgba(0, 82, 255, 0.3)',
            }}
          >
            <Sparkles size={20} color="#ffffff" />
          </div>
          <span
            style={{ fontWeight: '800', fontSize: '1.35rem', letterSpacing: '-0.02em' }}
            className="text-gradient"
          >
            Techtonix
          </span>
          <span
            style={{
              fontSize: '0.68rem',
              padding: '2px 7px',
              borderRadius: '12px',
              background: 'rgba(16, 185, 129, 0.15)',
              color: '#34d399',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontWeight: 700,
            }}
          >
            <span
              style={{
                width: '5px',
                height: '5px',
                borderRadius: '50%',
                background: '#34d399',
                display: 'inline-block',
              }}
            ></span>
            AI LIVE
          </span>
        </Link>

        {/* Center Nav Links */}
        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
          <Link
            to="/"
            className={`btn btn-sm ${isActive('/') ? 'btn-secondary' : 'btn-ghost'}`}
            style={{ gap: '0.4rem', fontSize: '0.85rem' }}
          >
            <Compass size={16} /> Feed
          </Link>

          <Link
            to="/chat"
            className={`btn btn-sm ${isActive('/chat') ? 'btn-secondary' : 'btn-ghost'}`}
            style={{ gap: '0.4rem', fontSize: '0.85rem' }}
          >
            <MessageSquare size={16} color="var(--accent-primary)" /> AI Chat
          </Link>

          <Link
            to="/analyze-doc"
            className={`btn btn-sm ${isActive('/analyze-doc') ? 'btn-secondary' : 'btn-ghost'}`}
            style={{ gap: '0.4rem', fontSize: '0.85rem' }}
          >
            <FileText size={16} color="#10b981" /> Documents
          </Link>

          <Link
            to="/transcribe"
            className={`btn btn-sm ${isActive('/transcribe') ? 'btn-secondary' : 'btn-ghost'}`}
            style={{ gap: '0.4rem', fontSize: '0.85rem' }}
          >
            <Radio size={16} color="#f59e0b" /> STT Audio
          </Link>

          <Link
            to="/dashboard"
            className={`btn btn-sm ${isActive('/dashboard') ? 'btn-secondary' : 'btn-ghost'}`}
            style={{ gap: '0.4rem', fontSize: '0.85rem' }}
          >
            <BarChart3 size={16} color="#8b5cf6" /> Dashboard
          </Link>
        </div>

        {/* Right Nav Actions */}
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
          <ThemeToggle />

          <Link
            to="/create"
            className="btn btn-primary btn-sm"
            style={{ gap: '0.4rem', fontSize: '0.85rem' }}
          >
            <PlusCircle size={16} /> Post Signal
          </Link>

          {user ? (
            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
              <span
                style={{
                  fontSize: '0.825rem',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  maxWidth: '140px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                <User size={14} color="var(--accent-primary)" />
                {user.user_metadata?.name || user.email?.split('@')[0]}
              </span>
              <button
                onClick={handleLogout}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '0.8rem', padding: '4px 8px' }}
                title="Sign out"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <Link to="/login" className="btn btn-secondary btn-sm" style={{ fontSize: '0.85rem' }}>
              <LogIn size={14} /> Login
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};
