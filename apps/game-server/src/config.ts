function requiredSecret(name: string, fallbackDev: string): string {
  const value = process.env[name] ?? (name === 'SESSION_SECRET' ? process.env.NEXTAUTH_SECRET : undefined);
  if (value) return value;
  if (process.env.NODE_ENV === 'production') {
    throw new Error(`${name} is not set`);
  }
  return fallbackDev;
}

export const config = {
  port: Number(process.env.GAME_SERVER_PORT ?? 4001),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:3000',
  sessionSecret: requiredSecret('SESSION_SECRET', 'dev-only-auth-secret-change-me'),
  personaEncryptionKey: requiredSecret(
    'PERSONA_ENCRYPTION_KEY',
    'dev-only-change-me-32chars-min!!',
  ),
};
