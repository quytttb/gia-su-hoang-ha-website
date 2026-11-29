import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockUseAuth = {
  user: null,
  register: vi.fn(),
  signOut: vi.fn().mockResolvedValue(undefined),
  resetPassword: vi.fn().mockResolvedValue(undefined),
  updatePassword: vi.fn().mockResolvedValue(undefined),
  clearError: vi.fn(),
  error: null,
};

const useSearchParamsMock = vi.fn(() => new URLSearchParams());

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => useSearchParamsMock(),
}));

beforeEach(() => {
  vi.resetAllMocks();
  useSearchParamsMock.mockReturnValue(new URLSearchParams());
  mockUseAuth.register.mockResolvedValue(undefined);
  mockUseAuth.signOut.mockResolvedValue(undefined);
  mockUseAuth.resetPassword.mockResolvedValue(undefined);
  mockUseAuth.updatePassword.mockResolvedValue(undefined);
  mockUseAuth.error = null;
});

import RegisterScreen from '@/components/screens/RegisterScreen';
import ForgotPasswordScreen from '@/components/screens/ForgotPasswordScreen';
import ResetPasswordScreen from '@/components/screens/ResetPasswordScreen';

describe('RegisterScreen', () => {
  it('rejects mismatched passwords and shows a validation error', async () => {
    render(<RegisterScreen />);

    fireEvent.change(screen.getByLabelText(/họ và tên/i), {
      target: { name: 'name', value: 'Nguyễn Văn A' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { name: 'email', value: 'a@example.com' },
    });
    fireEvent.change(screen.getAllByLabelText(/mật khẩu/i)[0], {
      target: { name: 'password', value: 'matkhau123' },
    });
    fireEvent.change(screen.getAllByLabelText(/nhập lại mật khẩu/i)[0], {
      target: { name: 'confirmPassword', value: 'matkhau456' },
    });

    fireEvent.click(screen.getByRole('button', { name: /đăng ký/i }));

    expect(await screen.findByText(/mật khẩu nhập lại không khớp/i)).toBeInTheDocument();
    expect(mockUseAuth.register).not.toHaveBeenCalled();
  });

  it('calls register on valid input then shows success screen', async () => {
    render(<RegisterScreen />);

    fireEvent.change(screen.getByLabelText(/họ và tên/i), {
      target: { name: 'name', value: 'Nguyễn Văn A' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { name: 'email', value: 'a@example.com' },
    });
    fireEvent.change(screen.getAllByLabelText(/mật khẩu/i)[0], {
      target: { name: 'password', value: 'matkhau123' },
    });
    fireEvent.change(screen.getAllByLabelText(/nhập lại mật khẩu/i)[0], {
      target: { name: 'confirmPassword', value: 'matkhau123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /đăng ký/i }));

    expect(mockUseAuth.register).toHaveBeenCalledWith({
      email: 'a@example.com',
      name: 'Nguyễn Văn A',
      password: 'matkhau123',
    });

    await waitFor(() => expect(screen.getByText(/đăng ký thành công/i)).toBeInTheDocument());
    expect(await screen.findByText(/đến trang đăng nhập/i)).toBeInTheDocument();
    expect(mockUseAuth.signOut).toHaveBeenCalled();
  });
});

describe('ForgotPasswordScreen', () => {
  it('sends reset request and shows neutral success without revealing email existence', async () => {
    render(<ForgotPasswordScreen />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { name: 'email', value: 'a@example.com' },
    });

    fireEvent.click(screen.getByRole('button', { name: /gửi liên kết đặt lại mật khẩu/i }));

    await waitFor(() => expect(mockUseAuth.resetPassword).toHaveBeenCalledWith('a@example.com'));
    expect(await screen.findByText(/nếu email này tồn tại/i)).toBeInTheDocument();
  });
});

describe('ResetPasswordScreen', () => {
  it('shows URL error when the recovery link is invalid', () => {
    useSearchParamsMock.mockReturnValue(new URLSearchParams('error_code=otp_expired'));
    render(<ResetPasswordScreen />);

    expect(screen.getByText(/liên kết đặt lại mật khẩu không hợp lệ/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /yêu cầu đặt lại mật khẩu/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cập nhật mật khẩu/i })).toBeDisabled();
  });

  it('rejects mismatched new passwords', async () => {
    render(<ResetPasswordScreen />);

    fireEvent.change(screen.getAllByLabelText(/mật khẩu mới/i)[0], {
      target: { name: 'newPassword', value: 'matkhau123' },
    });
    fireEvent.change(screen.getAllByLabelText(/nhập lại mật khẩu mới/i)[0], {
      target: { name: 'confirmPassword', value: 'matkhau456' },
    });

    fireEvent.click(screen.getByRole('button', { name: /cập nhật mật khẩu/i }));

    expect(await screen.findByText(/mật khẩu nhập lại không khớp/i)).toBeInTheDocument();
    expect(mockUseAuth.updatePassword).not.toHaveBeenCalled();
  });

  it('calls updatePassword with matching passwords and shows success', async () => {
    render(<ResetPasswordScreen />);

    fireEvent.change(screen.getAllByLabelText(/mật khẩu mới/i)[0], {
      target: { name: 'newPassword', value: 'matkhau123' },
    });
    fireEvent.change(screen.getAllByLabelText(/nhập lại mật khẩu mới/i)[0], {
      target: { name: 'confirmPassword', value: 'matkhau123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /cập nhật mật khẩu/i }));

    await waitFor(() => expect(mockUseAuth.updatePassword).toHaveBeenCalledWith('matkhau123'));
    await waitFor(() =>
      expect(screen.getByText(/đặt lại mật khẩu thành công/i)).toBeInTheDocument()
    );
  });
});
