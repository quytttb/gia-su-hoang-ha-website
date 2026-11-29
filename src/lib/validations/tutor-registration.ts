import { z } from 'zod';
import { classRegistrationSchema } from './class-registration';
import { requiredString } from './common';

export const tutorRegistrationSchema = classRegistrationSchema.extend({
  tutorCriteria: requiredString('tiêu chí tìm Gia sư').max(500, 'Tiêu chí quá dài'),
});

export type TutorRegistrationFormValues = z.infer<typeof tutorRegistrationSchema>;
