import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import AuthLayout from './AuthLayout';

function ChildStub() {
  return <div data-testid="child-content">Nội dung trang con</div>;
}

describe('AuthLayout', () => {
  it('render Outlet để hiển thị nội dung route con bên trong wrapper .auth-layout', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<ChildStub />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId('child-content')).toBeInTheDocument();
    expect(document.querySelector('.auth-layout')).toBeInTheDocument();
    expect(document.querySelector('.auth-layout')).toContainElement(
      screen.getByTestId('child-content')
    );
  });
});
