import { z } from 'zod';

// contracts/03 Fields. The time zone is only checked for shape here; the service checks the name (T3).
const organizationName = z.string().trim().min(1).max(150);
// Trimmed but never changed to lower case: the slug is fixed after creation, so it is not guessed (T3-7).
const slug = z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const timezone = z.string().trim().min(1).max(64);

/** OR-01. */
export const registerBody = z.object({
  displayName: z.string().trim().min(1).max(150),
  email: z.string().trim().toLowerCase().min(1).max(254).pipe(z.email()),
  // At least 6 characters (Owner decision, 2026-12-04); the upper bound keeps hashing time small.
  password: z.string().min(6).max(128),
  organizationName,
  slug,
  timezone,
});

/** OR-02. */
export const createOrganizationBody = z.object({ name: organizationName, slug, timezone });

/** OR-05. Other fields, the slug among them, are ignored; an empty result is refused by the controller (U-1). */
export const updateOrganizationBody = z.object({ name: organizationName.optional(), timezone: timezone.optional() });
