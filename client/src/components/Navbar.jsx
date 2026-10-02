import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PlusCircle, LogIn, LogOut, Shield, Compass, Sparkles } from 'lucide-react';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      backgroundColor: 'rgba(13, 17, 23, 0.8)',
      borderBottom: '1px solid var(--border-subtle)',
      padding: '0.9rem 0',
      marginBottom: '2rem'
    }}>
      <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            background: 'var(--accent-gradient)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--accent-glow)'
          }}>
            <Sparkles size={20} color="#ffffff" />
          </div>
          <span style={{ fontWeight: '800', fontSize: '1.4rem', letterSpacing: '-0.02em' }} className="text-gradient">
            Techtonix
          </span>
          <span style={{
            fontSize: '0.7rem',
            padding: '2px 8px',
            borderRadius: '12px',
            background: 'rgba(16, 185, 129, 0.15)',
            color: '#34d399',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            marginLeft: '4px'
          }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#34d399', display: 'inline-block' }} className="animate-pulse-subtle"></span>
            LIVE
          </span>
        </Link>

        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <Link to="/" className="btn btn-ghost" style={{ gap: '0.4rem', fontSize: '0.9rem' }}>
            <Compass size={18} /> Explore Feed
          </Link>

          <Link to="/create" className="btn btn-primary" style={{ gap: '0.4rem', fontSize: '0.9rem' }}>
            <PlusCircle size={18} /> Post Update
          </Link>

          {user ? (
            <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Shield size={14} color="var(--accent-primary)" /> {user.email?.split('@')[0]}
              </span>
              <button
                onClick={handleLogout}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '0.825rem' }}
              >
                <LogOut size={14} /> Logout
              </button>
            </div>
          ) : (
            <Link to="/login" className="btn btn-secondary btn-sm">
              <LogIn size={15} /> Login
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};
