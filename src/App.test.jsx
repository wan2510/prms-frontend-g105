import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('./routes/AppRoutes', () => ({
  default: () => <div data-testid="app-routes">App Routes</div>,
}));

import App from './App';

describe('App', () => {
  it('render AppRoutes', () => {
    render(<App />);
    expect(screen.getByTestId('app-routes')).toBeInTheDocument();
  });
});
