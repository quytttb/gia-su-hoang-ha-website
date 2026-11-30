'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

const ResetPasswordScreen: React.FC = () => {
  const [form, setForm] = useState({ newPassword: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [succeeded, setSucceeded] = useState(false);

  const { updatePassword, clearError } = useAuth();
  const searchParams = useSearchParams();

  const recoveryCode = searchParams?.get('code');
  const urlErrorCode = searchParams?.get('error_code');
  const urlErrorDescription = searchParams?.get('error_description');

  // Supabase trả về `?code=...` khi liên kết khôi phục hợp lệ; ngược lại trả
  // về `error_code`/`error_description` và phiên khôi phục không tồn tại.
  const urlError =
    !recoveryCode && (urlErrorCode || urlErrorDescription)
      ? 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu liên kết mới.'
      : null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    clearError();
    setLocalError(null);
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const { newPassword, confirmPassword } = form;

    if (!newPassword || newPassword.length < 6) {
      setLocalError('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }

    if (newPassword !== confirmPassword) {
      setLocalError('Mật khẩu nhập lại không khớp');
      return;
    }

    try {
      setIsLoading(true);
      await updatePassword(newPassword);
      setSucceeded(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Cập nhật mật khẩu thất bại';
      setLocalError(
        /token|session|expired/i.test(message)
          ? 'Liên kết đặt lại mật khẩu đã hết hạn hoặc không hợp lệ. Vui lòng yêu cầu liên kết mới.'
          : message
      );
    } finally {
      setIsLoading(false);
    }
  };

  const displayError = localError || urlError;
  const formDisabled = isLoading || Boolean(urlError);

  if (succeeded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primary/10 dark:bg-background py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="text-center">
            <Link href="/" className="inline-block">
              <h1 className="text-3xl font-bold text-primary mb-2">Gia Sư Hoàng Hà</h1>
            </Link>
            <h2 className="text-xl font-semibold text-foreground mb-2">
              Đặt lại mật khẩu thành công
            </h2>
          </div>
          <Card className="shadow-lg">
            <CardContent className="p-6 sm:p-8 space-y-4 text-center">
              <Alert>
                <AlertDescription>
                  Mật khẩu của bạn đã được cập nhật. Vui lòng đăng nhập với mật khẩu mới.
                </AlertDescription>
              </Alert>
              <Button asChild className="w-full">
                <Link href="/login">Đến trang đăng nhập</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-primary/10 dark:bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <Link href="/" className="inline-block">
            <h1 className="text-3xl font-bold text-primary mb-2">Gia Sư Hoàng Hà</h1>
          </Link>
          <h2 className="text-xl font-semibold text-foreground mb-2">Đặt lại mật khẩu</h2>
          <p className="text-muted-foreground">Nhập mật khẩu mới cho tài khoản của bạn</p>
        </div>

        <Card className="shadow-lg">
          <CardContent className="p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {displayError && (
                <Alert variant="destructive">
                  <AlertDescription>{displayError}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="newPassword">Mật khẩu mới</Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    name="newPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={form.newPassword}
                    onChange={handleInputChange}
                    placeholder="Tối thiểu 6 ký tự"
                    disabled={formDisabled}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute inset-y-0 right-0 h-full px-3"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={formDisabled}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Nhập lại mật khẩu mới</Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={form.confirmPassword}
                  onChange={handleInputChange}
                  placeholder="Nhập lại mật khẩu"
                  disabled={formDisabled}
                />
              </div>

              <Button type="submit" className="w-full" disabled={formDisabled}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Đang cập nhật...
                  </>
                ) : (
                  'Cập nhật mật khẩu'
                )}
              </Button>

              <div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1 text-center text-sm">
                <span className="text-muted-foreground">Chưa có liên kết?</span>
                <Link href="/forgot-password" className="text-primary hover:underline">
                  Yêu cầu đặt lại mật khẩu
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="text-center">
          <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
            ← Quay về Website
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordScreen;
