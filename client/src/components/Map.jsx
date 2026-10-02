import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Layers,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Compass,
  X,
  ArrowUpRight,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

export const Map = ({
  posts = [],
  height = '460px',
  fullControls = true,
  selectedPostId = null,
}) => {
  const [activePin, setActivePin] = useState(() => {
    return selectedPostId ? posts.find((p) => p.id === selectedPostId) : null;
  });
  const [zoomLevel, setZoomLevel] = useState(1);
  const [activeLayer, setActiveLayer] = useState('all');

  const getPinColor = (category) => {
    switch (category?.toLowerCase()) {
      case 'issues':
        return '#e11d48'; // Rose
      case 'lost & found':
        return '#d97706'; // Amber
      case 'opportunities':
        return '#4f46e5'; // Indigo
      case 'events':
        return '#7c3aed'; // Purple
      default:
        return '#0052FF'; // Accent
    }
  };

  const filteredPosts = posts.filter((p) => {
    if (activeLayer === 'all') return true;
    if (activeLayer === 'urgent') return p.urgency === 'High';
    return p.category.toLowerCase() === activeLayer.toLowerCase();
  });

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height,
        backgroundColor: '#f3f4f1',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        border: '1px solid var(--border-strong)',
        boxShadow: 'var(--shadow-sm)',
        backgroundImage: `
          radial-gradient(#dcded9 1.5px, transparent 1.5px),
          linear-gradient(to right, #e8eae6 1px, transparent 1px),
          linear-gradient(to bottom, #e8eae6 1px, transparent 1px)
        `,
        backgroundSize: '24px 24px, 48px 48px, 48px 48px',
        userSelect: 'none',
      }}
      className="techtonix-map-container"
      id="map-container"
    >
      {/* Decorative Simulated Geographic Elements */}
      <svg
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          opacity: 0.65,
        }}
      >
        {/* River */}
        <path
          d="M -20,200 Q 180,240 320,180 T 680,260 T 1100,220"
          fill="none"
          stroke="#d0e2ff"
          strokeWidth="32"
          strokeLinecap="round"
        />
        <path
          d="M -20,200 Q 180,240 320,180 T 680,260 T 1100,220"
          fill="none"
          stroke="#b3d1ff"
          strokeWidth="14"
          strokeLinecap="round"
        />
        {/* Main Arterial Roads */}
        <line x1="0" y1="120" x2="100%" y2="120" stroke="#ffffff" strokeWidth="8" />
        <line x1="0" y1="340" x2="100%" y2="340" stroke="#ffffff" strokeWidth="6" />
        <line x1="380" y1="0" x2="380" y2="100%" stroke="#ffffff" strokeWidth="8" />
        <line x1="720" y1="0" x2="720" y2="100%" stroke="#ffffff" strokeWidth="6" />
        {/* Park Zones */}
        <rect x="80" y="260" width="140" height="120" rx="16" fill="#e2f0d9" opacity="0.7" />
        <rect x="520" y="40" width="160" height="100" rx="16" fill="#e2f0d9" opacity="0.7" />
      </svg>

      {/* Floating Top-Left Layer Indicator */}
      <div
        style={{
          position: 'absolute',
          top: '16px',
          left: '16px',
          zIndex: 10,
          display: 'flex',
          gap: '6px',
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(8px)',
          padding: '4px',
          borderRadius: 'var(--radius-full)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <button
          onClick={() => setActiveLayer('all')}
          style={{
            background: activeLayer === 'all' ? 'var(--text-primary)' : 'none',
            color: activeLayer === 'all' ? '#fff' : 'var(--text-secondary)',
            border: 'none',
            borderRadius: 'var(--radius-full)',
            padding: '4px 10px',
            fontSize: '0.75rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          All ({posts.length})
        </button>
        <button
          onClick={() => setActiveLayer('urgent')}
          style={{
            background: activeLayer === 'urgent' ? 'var(--rose)' : 'none',
            color: activeLayer === 'urgent' ? '#fff' : 'var(--text-secondary)',
            border: 'none',
            borderRadius: 'var(--radius-full)',
            padding: '4px 10px',
            fontSize: '0.75rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '3px',
          }}
        >
          <AlertCircle size={11} />
          <span>Urgent</span>
        </button>
      </div>

      {/* Floating Zoom & Compass Controls */}
      {fullControls && (
        <div
          style={{
            position: 'absolute',
            bottom: '16px',
            right: '16px',
            zIndex: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(8px)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-sm)',
            overflow: 'hidden',
          }}
        >
          <button
            onClick={() => setZoomLevel((z) => Math.min(1.4, z + 0.1))}
            style={{
              background: 'none',
              border: 'none',
              padding: '8px',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title="Zoom In"
          >
            <ZoomIn size={16} />
          </button>
          <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)' }} />
          <button
            onClick={() => setZoomLevel((z) => Math.max(0.8, z - 0.1))}
            style={{
              background: 'none',
              border: 'none',
              padding: '8px',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title="Zoom Out"
          >
            <ZoomOut size={16} />
          </button>
        </div>
      )}

      {/* Map Interactive Pins */}
      {filteredPosts.map((post) => {
        const pinColor = getPinColor(post.category);
        const isSelected = activePin?.id === post.id;
        const x = post.coordinates?.x || 50;
        const y = post.coordinates?.y || 50;

        return (
          <div
            key={post.id}
            style={{
              position: 'absolute',
              top: `${y}%`,
              left: `${x}%`,
              transform: `translate(-50%, -100%) scale(${zoomLevel})`,
              zIndex: isSelected ? 30 : 20,
              cursor: 'pointer',
              transition: 'transform 0.15s ease',
            }}
            onClick={() => setActivePin(post)}
            id={`map-pin-${post.id}`}
          >
            {/* Pulse effect for urgent posts */}
            {post.urgency === 'High' && (
              <div
                style={{
                  position: 'absolute',
                  top: '12px',
                  left: '12px',
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  backgroundColor: pinColor,
                  opacity: 0.4,
                  transform: 'translate(-50%, -50%)',
                  animation: 'pulseGlow 1.8s infinite',
                }}
              />
            )}

            {/* Pin Badge */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                backgroundColor: isSelected ? 'var(--text-primary)' : 'var(--bg-surface)',
                color: isSelected ? '#ffffff' : 'var(--text-primary)',
                padding: '4px 8px',
                borderRadius: 'var(--radius-full)',
                boxShadow: isSelected ? 'var(--shadow-md)' : 'var(--shadow-sm)',
                border: `2px solid ${pinColor}`,
                fontSize: '0.75rem',
                fontWeight: 700,
                whiteSpace: 'nowrap',
              }}
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: pinColor,
                }}
              />
              <span>{post.category}</span>
            </div>

            {/* Pin Arrow */}
            <div
              style={{
                width: 0,
                height: 0,
                borderLeft: '5px solid transparent',
                borderRight: '5px solid transparent',
                borderTop: `6px solid ${pinColor}`,
                margin: '0 auto',
              }}
            />
          </div>
        );
      })}

      {/* Selected Post Popover Detail Card */}
      {activePin && (
        <div
          className="card"
          style={{
            position: 'absolute',
            bottom: '20px',
            left: '20px',
            maxWidth: '340px',
            zIndex: 40,
            padding: '16px',
            backgroundColor: 'rgba(255, 255, 255, 0.98)',
            backdropFilter: 'blur(10px)',
            boxShadow: 'var(--shadow-lg)',
            border: '1px solid var(--border-strong)',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '8px',
              marginBottom: '8px',
            }}
          >
            <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
              {activePin.category}
            </span>
            <button
              onClick={() => setActivePin(null)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '2px',
              }}
            >
              <X size={15} />
            </button>
          </div>

          <h4
            style={{
              fontSize: '0.95rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
              marginBottom: '6px',
              lineHeight: 1.3,
            }}
          >
            {activePin.title}
          </h4>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
              marginBottom: '12px',
            }}
          >
            <MapPin size={13} color="var(--accent-primary)" />
            <span>{activePin.location}</span>
          </div>

          <Link
            to={`/post/${activePin.id}`}
            className="btn btn-primary btn-sm"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            <span>View Signal Details</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>
      )}
    </div>
  );
};
