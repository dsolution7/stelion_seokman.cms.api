import { z } from 'zod';

export const loginBodySchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(200),
});

export const refreshBodySchema = z.object({ refresh_token: z.string().min(1).max(2000) });
