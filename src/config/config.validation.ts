const REQUIRED_ENV_VARS = ['DATABASE_URL', 'JWT_SECRET', 'REDIS_URL'] as const;

export function validateEnv() {
  const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]?.trim());

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`,
    );
  }

  const minimumLength = process.env.NODE_ENV === 'production' ? 32 : 16;
  const secret = process.env.JWT_SECRET ?? '';

  if (secret.length < minimumLength) {
    throw new Error(
      `JWT_SECRET must be at least ${minimumLength} characters${
        process.env.NODE_ENV === 'production' ? ' in production' : ''
      }.`,
    );
  }

  const expiresIn = Number(process.env.JWT_EXPIRES_IN ?? 3600);

  if (!Number.isInteger(expiresIn) || expiresIn <= 0) {
    throw new Error('JWT_EXPIRES_IN must be a positive number of seconds.');
  }
}
