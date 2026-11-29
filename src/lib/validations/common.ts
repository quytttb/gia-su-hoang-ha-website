import { z } from 'zod';

const phoneRegex = /^0[35789]\d{8}$/;

export const phoneSchema = z
  .string()
  .max(32, 'Số điện thoại không hợp lệ')
  .min(1, 'Số điện thoại không được để trống')
  .transform(v => {
    const compact = v.replace(/\s+/g, '');
    return compact.startsWith('+84') ? `0${compact.slice(3)}` : compact;
  })
  .refine(v => phoneRegex.test(v), 'Số điện thoại không hợp lệ');

export const nameSchema = z
  .string()
  .trim()
  .min(2, 'Họ tên phải có ít nhất 2 ký tự')
  .max(100, 'Họ tên không được quá 100 ký tự')
  .refine(v => !/[<>{}[\]\\]/.test(v), 'Họ tên chứa ký tự không hợp lệ');

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email không được để trống')
  .max(254, 'Email không hợp lệ')
  .email('Email không hợp lệ')
  .toLowerCase()
  .refine(v => !v.includes('%') && !v.includes('..'), 'Email chứa ký tự không hợp lệ');

export const messageSchema = z
  .string()
  .trim()
  .min(10, 'Tin nhắn phải có ít nhất 10 ký tự')
  .max(1000, 'Tin nhắn không được quá 1000 ký tự');

export const requiredString = (label: string) => z.string().trim().min(1, `Vui lòng nhập ${label}`);
