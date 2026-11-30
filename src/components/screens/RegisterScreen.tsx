'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

const RegisterScreen: React.FC = () => {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [succeeded, setSucceeded] = useState(false);

  const { register, signOut, error, clearError } = useAuth();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    clearError();
    setLocalError(null);
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const { name, email, password, confirmPassword } = form;

    if (!name.trim()) {
      setLocalError('Vui lòng nhập họ tên');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setLocalError('Email không hợp lệ');
      return;
    }

    if (!password || password.length < 6) {
      setLocalError('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }

    if (password !== confirmPassword) {
      setLocalError('Mật khẩu nhập lại không khớp');
      return;
    }

    try {
      setIsLoading(true);
      await register({ email, password, name: name.trim() });
      // Đăng ký xong không giữ phiên tự động: tài khoản mới ở vai trò người
      // dùng, cần đăng nhập thủ công để vào đúng luồng của mình.
      await signOut().catch(() => {});
      setSucceeded(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      if (/status 500|internal server/i.test(message)) {
        setLocalError(
          'Hệ thống đăng ký đang gặp sự cố tạm thời. Nếu bạn vừa nhận được email xác minh, hãy kiểm tra hộp thư và nhấn liên kết để kích hoạt tài khoản; sau đó đăng nhập lại. Nếu chưa nhận được email, vui lòng thử lại sau ít phút.'
        );
      } else if (!(err instanceof Error)) {
        setLocalError('Đăng ký thất bại. Vui lòng thử lại.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const displayError = localError || error;

  if (succeeded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primary/10 dark:bg-background py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="text-center">
            <Link href="/" className="inline-block">
              <h1 className="text-3xl font-bold text-primary mb-2">Gia Sư Hoàng Hà</h1>
            </Link>
            <h2 className="text-xl font-semibold text-foreground mb-2">Đăng ký thành công</h2>
          </div>
          <Card className="shadow-lg">
            <CardContent className="p-6 sm:p-8 space-y-4 text-center">
              <Alert>
                <AlertDescription>
                  Tài khoản của bạn đã được tạo. Vui lòng đăng nhập để tiếp tục.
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
          <h2 className="text-xl font-semibold text-foreground mb-2">Đăng ký tài khoản</h2>
          <p className="text-muted-foreground">
            Tạo tài khoản để sử dụng các tính năng của hệ thống
          </p>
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
                <Label htmlFor="name">Họ và tên</Label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={form.name}
                  onChange={handleInputChange}
                  placeholder="Nhập họ và tên của bạn"
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={handleInputChange}
                  placeholder="Nhập email của bạn"
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Mật khẩu</Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={form.password}
                    onChange={handleInputChange}
                    placeholder="Tối thiểu 6 ký tự"
                    disabled={isLoading}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute inset-y-0 right-0 h-full px-3"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Nhập lại mật khẩu</Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={form.confirmPassword}
                  onChange={handleInputChange}
                  placeholder="Nhập lại mật khẩu"
                  disabled={isLoading}
                />
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Đang đăng ký...
                  </>
                ) : (
                  'Đăng ký'
                )}
              </Button>

              <div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1 text-center text-sm">
                <span className="text-muted-foreground">Đã có tài khoản?</span>
                <Link href="/login" className="text-primary hover:underline">
                  Đăng nhập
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

export default RegisterScreen;
