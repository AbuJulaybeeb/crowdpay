import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { useTranslation } from 'react-i18next';
import ResetPassword from '../../pages/ResetPassword';
import { renderWithProviders } from '../renderWithProviders';

const apiMocks = vi.hoisted(() => ({
  resetPassword: vi.fn().mockResolvedValue({}),
}));

vi.mock('../../services/api', () => ({ api: apiMocks }));

describe('ResetPassword page', () => {
  beforeEach(() => {
    apiMocks.resetPassword.mockReset().mockResolvedValue({});
    useTranslation().i18n.language = 'en';
  });

  afterEach(() => {
    useTranslation().i18n.language = 'en';
  });

  it('submits the reset password form with a valid token', async () => {
    renderWithProviders(<ResetPassword />, { route: '/reset-password?token=abc123' });

    const passwordInputs = screen.getAllByPlaceholderText(/New password/i);
    fireEvent.change(passwordInputs[0], {
      target: { value: 'Password1' },
    });
    fireEvent.change(passwordInputs[1], {
      target: { value: 'Password1' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Reset password/i }));

    await waitFor(() =>
      expect(apiMocks.resetPassword).toHaveBeenCalledWith({
        token: 'abc123',
        password: 'Password1',
      })
    );
  });

  it('displays localized mismatch and policy errors in English and French', async () => {
    const cases = [
      {
        lang: 'en',
        mismatch: 'Passwords do not match',
        minLength: 'Password must be at least 8 characters long',
        lowercase: 'Password must include a lowercase letter',
        uppercase: 'Password must include an uppercase letter',
        number: 'Password must include a number',
      },
      {
        lang: 'fr',
        mismatch: 'Les mots de passe ne correspondent pas',
        minLength: 'Le mot de passe doit contenir au moins 8 caractères',
        lowercase: 'Le mot de passe doit contenir une lettre minuscule',
        uppercase: 'Le mot de passe doit contenir une lettre majuscule',
        number: 'Le mot de passe doit contenir un chiffre',
      },
    ];

    const { i18n } = useTranslation();

    for (const localeCase of cases) {
      i18n.language = localeCase.lang;
      const { container, unmount } = renderWithProviders(<ResetPassword />, {
        route: '/reset-password?token=abc123',
      });
      const form = container.querySelector('form');
      const [newInput, confirmInput] = screen.getAllByPlaceholderText(/New password/i);

      fireEvent.change(newInput, { target: { value: 'Password1' } });
      fireEvent.change(confirmInput, { target: { value: 'Password2' } });
      fireEvent.submit(form);
      expect(await screen.findByText(localeCase.mismatch)).toBeInTheDocument();

      fireEvent.change(newInput, { target: { value: 'Ab1' } });
      fireEvent.change(confirmInput, { target: { value: 'Ab1' } });
      fireEvent.submit(form);
      expect(await screen.findByText(localeCase.minLength)).toBeInTheDocument();

      fireEvent.change(newInput, { target: { value: 'PASSWORD1' } });
      fireEvent.change(confirmInput, { target: { value: 'PASSWORD1' } });
      fireEvent.submit(form);
      expect(await screen.findByText(localeCase.lowercase)).toBeInTheDocument();

      fireEvent.change(newInput, { target: { value: 'password1' } });
      fireEvent.change(confirmInput, { target: { value: 'password1' } });
      fireEvent.submit(form);
      expect(await screen.findByText(localeCase.uppercase)).toBeInTheDocument();

      fireEvent.change(newInput, { target: { value: 'Password' } });
      fireEvent.change(confirmInput, { target: { value: 'Password' } });
      fireEvent.submit(form);
      expect(await screen.findByText(localeCase.number)).toBeInTheDocument();

      expect(apiMocks.resetPassword).not.toHaveBeenCalled();
      unmount();
    }
  });
});
