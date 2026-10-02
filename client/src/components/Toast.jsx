import React, { createContext, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = (message, type = 'success', duration = 3500) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      removeToast(id);
    }, duration);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast: addToast }}>
      {children}
      {/* Toast Render Area */}
      <div
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          pointerEvents: 'none',
        }}
      >
        {toasts.map((toast) => {
          let Icon = CheckCircle2;
          let iconColor = 'var(--emerald)';
          let borderColor = 'var(--emerald-border)';

          if (toast.type === 'error') {
            Icon = AlertCircle;
            iconColor = 'var(--rose)';
            borderColor = 'var(--rose-border)';
          } else if (toast.type === 'info') {
            Icon = Info;
            iconColor = 'var(--accent-primary)';
            borderColor = 'var(--accent-primary-border)';
          }

          return (
            <div
              key={toast.id}
              className="card animate-fade-in"
              style={{
                pointerEvents: 'auto',
                padding: '12px 16px',
                backgroundColor: 'var(--bg-surface)',
                border: `1px solid ${borderColor}`,
                boxShadow: 'var(--shadow-md)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                minWidth: '280px',
                maxWidth: '400px',
                borderRadius: 'var(--radius-md)',
              }}
            >
              <Icon size={18} color={iconColor} style={{ flexShrink: 0 }} />
              <span
                style={{
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: 'var(--text-primary)',
                  flex: 1,
                }}
              >
                {toast.message}
              </span>
              <button
                onClick={() => removeToast(toast.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '2px',
                }}
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
};
