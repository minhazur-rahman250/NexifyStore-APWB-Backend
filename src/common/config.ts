/** Reads settings from the environment and refuses to start when something unsafe is missing. */
export function readConfig(env: NodeJS.ProcessEnv = process.env) {
  const production = env.NODE_ENV === 'production';
  const jwtSecret = env.JWT_SECRET ?? '';
  if (jwtSecret.length < 32)
    throw new Error('JWT_SECRET must have at least 32 characters. See .env.example.');
  if (production && !env.DATABASE_URL) throw new Error('DATABASE_URL is required in production.');
  if (production && env.SEED_PASSWORD)
    throw new Error('SEED_PASSWORD adds sample accounts. Do not set it in production.');
  return {
    production,
    jwtSecret,
    databaseUrl: env.DATABASE_URL,
    databaseSsl: env.DATABASE_SSL === 'true',
    admin:
      env.ADMIN_EMAIL && env.ADMIN_PASSWORD ? { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD } : null,
    seedPassword: env.SEED_PASSWORD,
    port: Number(env.PORT ?? 7000),
    corsOrigin: env.CORS_ORIGIN?.split(',').map((s) => s.trim()),
    trustProxy: Number(env.TRUST_PROXY ?? 0),
    smtpUrl: env.SMTP_URL,
    mailFrom: env.MAIL_FROM,
  };
}
export type Config = ReturnType<typeof readConfig>;
