import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../../projectManager/pages/PMConflictPage', () => ({
  default: ({ actorLabel }) => <div data-testid="pm-conflict-page">actor={actorLabel}</div>,
}));

import TLConflictPage from './TLConflictPage';

describe('TLConflictPage', () => {
  it('render PMConflictPage dùng chung với actorLabel="Team Lead"', () => {
    render(<TLConflictPage />);
    expect(screen.getByTestId('pm-conflict-page')).toHaveTextContent('actor=Team Lead');
  });
});
