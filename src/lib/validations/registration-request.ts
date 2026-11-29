import { z } from 'zod';
import { classRegistrationSchema } from './class-registration';
import { tutorRegistrationSchema } from './tutor-registration';

export const registrationRequestSchema = z.discriminatedUnion('type', [
  classRegistrationSchema.extend({
    type: z.literal('class'),
    classId: z.string().trim().min(1, 'Vui lòng chọn lớp học').max(256),
  }),
  tutorRegistrationSchema.extend({
    type: z.enum(['tutor_teacher', 'tutor_student']),
  }),
]);

export type CreateRegistrationInput = z.infer<typeof registrationRequestSchema>;
