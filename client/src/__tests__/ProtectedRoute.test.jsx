import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { AuthProvider } from '../context/AuthContext';

describe('ProtectedRoute Component', () => {
  it('renders auth required message when user is unauthenticated', () => {
    render(
      <AuthProvider>
        <BrowserRouter>
          <ProtectedRoute>
            <div data-testid="secret-content">Secret Content</div>
          </ProtectedRoute>
        </BrowserRouter>
      </AuthProvider>
    );

    expect(screen.getByText(/Authentication Required/i)).toBeDefined();
    expect(screen.queryByTestId('secret-content')).toBeNull();
  });
});
