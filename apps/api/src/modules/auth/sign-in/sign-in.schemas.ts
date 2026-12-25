import { z } from 'zod';

/** ID-01. The minimum password length is checked when a password is set, not at sign-in. */
export const signInBody = z.object({
  email: z.string().trim().toLowerCase().min(1).max(254),
  password: z.string().min(1).max(128),
});
