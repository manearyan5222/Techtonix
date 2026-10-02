import React from 'react';
import { Sparkles, MessageSquare, Lightbulb, RefreshCw } from 'lucide-react';

export const CreatePostEditor = ({
  rawText,
  setRawText,
  onAnalyze,
  isAnalyzing,
  onSelectPrompt,
}) => {
  const examplePrompts = [
    'Lost my red water bottle near the central library around 2 PM.',
    'Water pipe leak on Oak Street causing minor flooding in lane 2.',
    'Hosting a weekend community tree planting at Riverside Park this Saturday 9 AM.',
    'Hiring a paid student research assistant for civic AI project at Metro Lab.',
  ];

  return (
    <div
      className="card"
      style={{
        padding: '32px',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-card)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div>
        {/* Editor Eyebrow */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
          <span className="eyebrow">
            <MessageSquare size={13} />
            <span>NATURAL LANGUAGE INPUT</span>
          </span>
        </div>

        <h3
          style={{
            fontSize: '1.25rem',
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginBottom: '8px',
          }}
        >
          What's happening in your area?
        </h3>
        <p
          style={{
            fontSize: '0.875rem',
            color: 'var(--text-secondary)',
            lineHeight: 1.5,
            marginBottom: '20px',
          }}
        >
          Write freely in plain language. Describe what you saw, lost, found, or want to announce.
        </p>

        {/* Textarea */}
        <div style={{ position: 'relative', marginBottom: '20px' }}>
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="e.g. Lost my red water bottle near the central library study tables around 2 PM..."
            className="input-control"
            rows={8}
            style={{
              resize: 'vertical',
              fontSize: '1rem',
              lineHeight: 1.6,
              padding: '16px',
            }}
            id="create-raw-text-input"
          />
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              marginTop: '6px',
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
            }}
          >
            <span>{rawText.length} characters</span>
          </div>
        </div>

        {/* Suggested Quick Starters */}
        <div style={{ marginBottom: '24px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              marginBottom: '8px',
            }}
          >
            <Lightbulb size={13} color="var(--amber)" />
            <span>Try an example</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {examplePrompts.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectPrompt(prompt)}
                style={{
                  textAlign: 'left',
                  padding: '8px 12px',
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.825rem',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--bg-subtle-hover)';
                  e.currentTarget.style.borderColor = 'var(--border-strong)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--bg-subtle)';
                  e.currentTarget.style.borderColor = 'var(--border-subtle)';
                }}
              >
                "{prompt}"
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Action: Analyze with AI */}
      <button
        type="button"
        onClick={onAnalyze}
        disabled={isAnalyzing || !rawText.trim()}
        className="btn btn-primary btn-lg"
        style={{ width: '100%' }}
        id="btn-analyze-with-ai"
      >
        {isAnalyzing ? (
          <>
            <RefreshCw size={18} className="animate-spin" />
            <span>Structuring Signal with AI...</span>
          </>
        ) : (
          <>
            <Sparkles size={18} />
            <span>Analyze with AI</span>
          </>
        )}
      </button>
    </div>
  );
};
