import { z } from 'zod';

export const freeTextSchema = z
  .string()
  .trim()
  .min(1, 'Съобщението не може да е празно')
  .max(500, 'Максимум 500 символа');

export const questionEventSchema = z.object({
  content: freeTextSchema,
});

export const answerEventSchema = z.object({
  content: freeTextSchema,
});

export const guessEventSchema = z.object({
  content: freeTextSchema,
});

export const roomCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{6}$/, 'Кодът на стаята трябва да е 6 символа');
