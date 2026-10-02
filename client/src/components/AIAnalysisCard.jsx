import React from 'react';
import {
  Sparkles,
  CheckCircle2,
  MapPin,
  Tag,
  Clock,
  AlertCircle,
  Send,
  Bookmark,
  Cpu,
  Edit3,
} from 'lucide-react';
import { CATEGORIES } from '../lib/mockData.js';

export const AIAnalysisCard = ({
  structuredData,
  setStructuredData,
  isAnalyzing,
  onPublish,
  onSaveDraft,
  isPublishing,
  hasAnalyzed,
}) => {
  if (isAnalyzing) {
    return (
      <div
        className="card"
        style={{
          padding: '36px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--accent-primary-border)',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          boxShadow: 'var(--shadow-md)',
          background: 'linear-gradient(180deg, #ffffff 0%, #f9fbff 100%)',
        }}
      >
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            backgroundColor: 'var(--accent-primary-subtle)',
            border: '1px solid var(--accent-primary-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '20px',
            color: 'var(--accent-primary)',
          }}
        >
          <Sparkles size={28} className="animate-pulse-subtle" />
        </div>

        <h4
          style={{
            fontSize: '1.2rem',
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginBottom: '8px',
          }}
        >
          AI Extracting Semantic Signal...
        </h4>
        <p
          style={{
            fontSize: '0.875rem',
            color: 'var(--text-secondary)',
            maxWidth: '320px',
            lineHeight: 1.5,
            marginBottom: '24px',
          }}
        >
          Categorizing entity, pinpointing location, calculating urgency, and generating structured
          tags.
        </p>

        {/* Skeleton Previews */}
        <div
          style={{
            width: '100%',
            maxWidth: '360px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div className="skeleton" style={{ height: '36px', width: '100%' }} />
          <div className="skeleton" style={{ height: '36px', width: '85%' }} />
          <div className="skeleton" style={{ height: '36px', width: '92%' }} />
        </div>
      </div>
    );
  }

  if (!hasAnalyzed || !structuredData) {
    return (
      <div
        className="card"
        style={{
          padding: '36px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px dashed var(--border-strong)',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          color: 'var(--text-muted)',
        }}
      >
        <div
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '14px',
            backgroundColor: 'var(--bg-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px',
          }}
        >
          <Cpu size={24} color="var(--text-muted)" />
        </div>

        <h4
          style={{
            fontSize: '1.1rem',
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginBottom: '6px',
          }}
        >
          AI Structuring Preview
        </h4>
        <p
          style={{
            fontSize: '0.875rem',
            color: 'var(--text-secondary)',
            maxWidth: '300px',
            lineHeight: 1.5,
          }}
        >
          Type your message on the left and click <strong>"Analyze with AI"</strong> to
          automatically extract category, location, and tags.
        </p>
      </div>
    );
  }

  return (
    <div
      className="card animate-fade-in"
      style={{
        padding: '32px',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--accent-primary-border)',
        boxShadow: 'var(--shadow-md)',
        background: 'linear-gradient(180deg, #ffffff 0%, #fbfdff 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100%',
      }}
    >
      <div>
        {/* Header Eyebrow */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '0.75rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--accent-primary)',
              }}
            >
              <Sparkles size={14} />
              <span>AI STRUCTURED</span>
            </span>
          </div>

          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              color: 'var(--emerald)',
              backgroundColor: 'var(--emerald-bg)',
              padding: '3px 8px',
              borderRadius: 'var(--radius-full)',
              border: '1px solid var(--emerald-border)',
            }}
          >
            Ready for Review
          </span>
        </div>

        {/* Editable Fields Form */}
        <div
          style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}
        >
          {/* Title Field */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.78rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--text-muted)',
                marginBottom: '6px',
              }}
            >
              Title
            </label>
            <input
              type="text"
              value={structuredData.title || ''}
              onChange={(e) => setStructuredData({ ...structuredData, title: e.target.value })}
              className="input-control"
              style={{ fontWeight: 600, fontSize: '0.95rem' }}
              id="ai-field-title"
            />
          </div>

          {/* Category & Urgency Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  color: 'var(--text-muted)',
                  marginBottom: '6px',
                }}
              >
                Category
              </label>
              <select
                value={structuredData.category || 'General'}
                onChange={(e) => setStructuredData({ ...structuredData, category: e.target.value })}
                className="input-control"
                style={{ fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer' }}
                id="ai-field-category"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  color: 'var(--text-muted)',
                  marginBottom: '6px',
                }}
              >
                Urgency
              </label>
              <select
                value={structuredData.urgency || 'Medium'}
                onChange={(e) => setStructuredData({ ...structuredData, urgency: e.target.value })}
                className="input-control"
                style={{ fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer' }}
                id="ai-field-urgency"
              >
                <option value="Low">Low Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="High">High Urgency</option>
              </select>
            </div>
          </div>

          {/* Location Field */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.78rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--text-muted)',
                marginBottom: '6px',
              }}
            >
              Detected Location
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                value={structuredData.location || ''}
                onChange={(e) => setStructuredData({ ...structuredData, location: e.target.value })}
                className="input-control"
                style={{ paddingLeft: '36px' }}
                id="ai-field-location"
              />
              <MapPin
                size={16}
                color="var(--accent-primary)"
                style={{ position: 'absolute', left: '12px', top: '13px' }}
              />
            </div>
          </div>

          {/* Tags Field */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.78rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--text-muted)',
                marginBottom: '6px',
              }}
            >
              Tags (Comma separated)
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                value={
                  Array.isArray(structuredData.tags)
                    ? structuredData.tags.join(', ')
                    : structuredData.tags || ''
                }
                onChange={(e) =>
                  setStructuredData({
                    ...structuredData,
                    tags: e.target.value
                      .split(',')
                      .map((t) => t.trim().replace(/^#/, ''))
                      .filter(Boolean),
                  })
                }
                className="input-control"
                style={{ paddingLeft: '36px' }}
                id="ai-field-tags"
              />
              <Tag
                size={15}
                color="var(--text-muted)"
                style={{ position: 'absolute', left: '12px', top: '14px' }}
              />
            </div>
          </div>

          {/* Suggested Expiry */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.78rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--text-muted)',
                marginBottom: '6px',
              }}
            >
              Suggested Expiry
            </label>
            <select
              value={structuredData.expiryHours || 24}
              onChange={(e) =>
                setStructuredData({ ...structuredData, expiryHours: Number(e.target.value) })
              }
              className="input-control"
              style={{ fontSize: '0.875rem' }}
              id="ai-field-expiry"
            >
              <option value={8}>8 hours (Time-sensitive)</option>
              <option value={24}>24 hours (Daily default)</option>
              <option value={48}>48 hours (Weekend notice)</option>
              <option value={72}>72 hours (3 days)</option>
              <option value={168}>7 days (1 week)</option>
            </select>
          </div>
        </div>

        {/* Small Review Banner */}
        <div
          style={{
            padding: '10px 14px',
            backgroundColor: 'var(--bg-subtle)',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-subtle)',
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '24px',
          }}
        >
          <CheckCircle2 size={16} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
          <span>
            AI suggested these details. Review and adjust before publishing to the community.
          </span>
        </div>
      </div>

      {/* Actions: Publish Post / Save Draft */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <button
          type="button"
          onClick={onPublish}
          disabled={isPublishing}
          className="btn btn-primary btn-lg"
          style={{ width: '100%', fontWeight: 700 }}
          id="btn-publish-post"
        >
          {isPublishing ? (
            <span>Publishing to Community...</span>
          ) : (
            <>
              <Send size={18} />
              <span>Publish Post</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onSaveDraft}
          disabled={isPublishing}
          className="btn btn-secondary"
          style={{ width: '100%' }}
          id="btn-save-draft"
        >
          <Bookmark size={16} />
          <span>Save Draft</span>
        </button>
      </div>
    </div>
  );
};
