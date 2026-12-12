import { z } from 'zod';

export const usernameSchema = z
  .string({ required_error: 'Потребителското име е задължително' })
  .trim()
  .min(3, 'Потребителското име трябва да е поне 3 символа')
  .max(20, 'Потребителското име трябва да е най-много 20 символа')
  .regex(/^[\p{L}\p{N}_.-]+$/u, 'Потребителското име съдържа непозволени символи');

export const emailSchema = z
  .string({ required_error: 'Имейлът е задължителен' })
  .trim()
  .toLowerCase()
  .email('Невалиден имейл адрес');

export const passwordSchema = z
  .string({ required_error: 'Паролата е задължителна' })
  .min(8, 'Паролата трябва да е поне 8 символа')
  .max(72, 'Паролата трябва да е най-много 72 символа');

export const accountSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const guestSchema = z.object({
  nickname: z
    .string()
    .trim()
    .min(2, 'Прякорът трябва да е поне 2 символа')
    .max(20, 'Прякорът трябва да е най-много 20 символа')
    .optional(),
});

export const resumeGuestSchema = z.object({
  userId: z.string().min(1, 'Липсва потребител'),
  token: z.string().min(1, 'Липсва ключ за продължаване'),
});

export const loginSchema = z.object({
  emailOrUsername: z.string({ required_error: 'Въведете имейл или потребителско име' }).trim().min(1, 'Въведете имейл или потребителско име'),
  password: z.string({ required_error: 'Паролата е задължителна' }).min(1, 'Паролата е задължителна'),
});

export const adminLoginSchema = z.object({
  username: z.string({ required_error: 'Въведете потребителско име' }).trim().min(1, 'Въведете потребителско име'),
  password: z.string({ required_error: 'Паролата е задължителна' }).min(1, 'Паролата е задължителна'),
});

const focusSchema = z.coerce.number().min(0, 'Минимум 0').max(100, 'Максимум 100');

/** Absolute http(s) or local public path (/portraits/…). */
const imageUrlField = z.preprocess(
  (v) => (v === '' || v === undefined ? null : v),
  z
    .string()
    .trim()
    .refine(
      (u) => /^https?:\/\//i.test(u) || /^\/portraits\/[A-Za-z0-9._-]+$/i.test(u),
      'Невалиден URL (http(s) или /portraits/…)',
    )
    .nullable(),
);

export const personalityCreateSchema = z.object({
  name: z
    .string({ required_error: 'Името е задължително' })
    .trim()
    .min(1, 'Името е задължително')
    .max(80, 'Името трябва да е най-много 80 символа'),
  imageUrl: imageUrlField,
  categoryId: z.preprocess(
    (v) => (v === '' || v === undefined ? null : v),
    z.string().uuid('Невалидна категория').nullable(),
  ),
  imageFocusX: focusSchema.default(50),
  imageFocusY: focusSchema.default(18),
  imageZoom: z.coerce.number().min(1, 'Минимум 1').max(3, 'Максимум 3').default(1),
  locale: z.string().trim().min(2).max(8).default('bg'),
});

export const personalityUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Името е задължително')
    .max(80, 'Името трябва да е най-много 80 символа')
    .optional(),
  imageUrl: imageUrlField.optional(),
  categoryId: z.preprocess(
    (v) => (v === '' || v === undefined ? null : v),
    z.string().uuid('Невалидна категория').nullable(),
  ).optional(),
  imageFocusX: focusSchema.optional(),
  imageFocusY: focusSchema.optional(),
  imageZoom: z.coerce.number().min(1, 'Минимум 1').max(3, 'Максимум 3').optional(),
  locale: z.string().trim().min(2).max(8).optional(),
});

export const personaModeSchema = z.enum(['RANDOM', 'CATEGORY', 'CUSTOM'], {
  errorMap: () => ({ message: 'Невалиден режим на личности' }),
});

export const playModeSchema = z.enum(['ALTERNATING', 'FIXED_ASKER'], {
  errorMap: () => ({ message: 'Невалиден режим на игра' }),
});

export const roomSettingsSchema = z.object({
  personaMode: personaModeSchema.default('RANDOM'),
  playMode: playModeSchema.default('ALTERNATING'),
  categoryId: z.string().min(1).nullish(),
});

export const readySchema = z.object({
  ready: z.boolean({ required_error: 'Липсва състояние на готовност' }),
  customPersonaForOpponent: z
    .string()
    .trim()
    .min(1, 'Името не може да е празно')
    .max(60, 'Името трябва да е най-много 60 символа')
    .optional(),
});
