/** What may be shown about an account. Never the password hash. */
export interface UserProfile {
  id: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
}
