import { z } from 'zod';
import { nameSchema, phoneSchema, requiredString } from './common';

export const classRegistrationSchema = z.object({
  parentName: nameSchema,
  parentPhone: phoneSchema,
  parentAddress: requiredString('địa chỉ phụ huynh').max(300, 'Địa chỉ quá dài'),
  name: nameSchema,
  school: requiredString('trường học').max(200, 'Tên trường quá dài'),
  academicDescription: z.string().trim().max(1000, 'Ghi chú quá dài').optional(),
});

export type ClassRegistrationFormValues = z.infer<typeof classRegistrationSchema>;
