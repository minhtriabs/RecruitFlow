/** Error codes of contracts/01-conventions.md with their HTTP status. */
export const ERROR_STATUS = {
  MALFORMED_REQUEST: 400,
  UNAUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  PERMISSION_DENIED: 403,
  ENTITLEMENT_REQUIRED: 403,
  SUBSCRIPTION_REQUIRED: 403,
  ORGANIZATION_SUSPENDED: 403,
  NOT_FOUND: 404,
  VERSION_CONFLICT: 409,
  INVALID_STATE: 409,
  DUPLICATE: 409,
  IDEMPOTENCY_MISMATCH: 409,
  INVITATION_UNAVAILABLE: 410,
  PAYLOAD_TOO_LARGE: 413,
  VALIDATION_FAILED: 422,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

const DEFAULT_MESSAGE: Record<ErrorCode, string> = {
  MALFORMED_REQUEST: 'The request could not be read.',
  UNAUTHENTICATED: 'Sign in to continue.',
  INVALID_CREDENTIALS: 'The email or password is incorrect.',
  PERMISSION_DENIED: 'You do not have permission to do this.',
  ENTITLEMENT_REQUIRED: 'The current plan does not include this.',
  SUBSCRIPTION_REQUIRED: 'A trial or an active plan is required.',
  ORGANIZATION_SUSPENDED: 'This organization is suspended.',
  NOT_FOUND: 'Not found.',
  VERSION_CONFLICT: 'Someone else changed this record. Reload and try again.',
  INVALID_STATE: 'This is not possible in the current state.',
  DUPLICATE: 'This already exists.',
  IDEMPOTENCY_MISMATCH: 'This request key was already used for a different request.',
  INVITATION_UNAVAILABLE: 'This invitation is no longer available.',
  PAYLOAD_TOO_LARGE: 'The request is too large.',
  VALIDATION_FAILED: 'Check the highlighted fields.',
  RATE_LIMITED: 'Too many attempts. Try again later.',
  INTERNAL_ERROR: 'Something went wrong.',
};

export type FieldErrors = Record<string, string>;

/** An expected failure. Services throw it; the error handler turns it into the response. */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly fields: FieldErrors | undefined;

  constructor(code: ErrorCode, options: { message?: string; fields?: FieldErrors; cause?: unknown } = {}) {
    super(options.message ?? DEFAULT_MESSAGE[code], { cause: options.cause });
    this.name = 'AppError';
    this.code = code;
    this.fields = options.fields;
  }

  get status(): number {
    return ERROR_STATUS[this.code];
  }
}
