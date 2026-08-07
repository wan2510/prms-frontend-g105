import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../components/DictionaryTab', () => ({
  default: ({ tabKey, fields }) => (
    <div data-testid={`dict-tab-${tabKey}`}>
      fieldsCount={fields.length}
    </div>
  ),
}));

import DictionaryPage from './DictionaryPage';

describe('DictionaryPage', () => {
  it('hiển thị tiêu đề và mô tả trang', () => {
    render(<DictionaryPage />);
    expect(screen.getByText('Dictionary Management')).toBeInTheDocument();
    expect(
      screen.getByText(/Skillset, Job Level, Job Position, Project Types, Report Types/)
    ).toBeInTheDocument();
  });

  it('render đủ 5 tab với nhãn đúng', () => {
    render(<DictionaryPage />);
    expect(screen.getByRole('tab', { name: /Skillset/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Job Level/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Job Position/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Project Types/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Report Types/ })).toBeInTheDocument();
  });

  it('tab đầu tiên (skillset) forward đúng tabKey và 3 field cho DictionaryTab', () => {
    render(<DictionaryPage />);
    expect(screen.getByTestId('dict-tab-skillset')).toHaveTextContent('fieldsCount=3');
  });

  it('tab job-level forward đúng 4 field (có thêm sortOrder)', async () => {
    render(<DictionaryPage />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('tab', { name: /Job Level/ }));
    expect(await screen.findByTestId('dict-tab-job-level')).toHaveTextContent('fieldsCount=4');
  });
});
