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

export const loginSchema = z.object({
  emailOrUsername: z.string({ required_error: 'Въведете имейл или потребителско име' }).trim().min(1, 'Въведете имейл или потребителско име'),
  password: z.string({ required_error: 'Паролата е задължителна' }).min(1, 'Паролата е задължителна'),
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
