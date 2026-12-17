export const SECURITY_CONFIG = {
  registrationMaxBodyBytes: 8 * 1024,
  rateLimitWindowMs: 15 * 60 * 1000,
  rateLimitMaxRequests: 8,
  deduplicationWindowMs: 10 * 60 * 1000,
  allowedOrigins: [
    "http://127.0.0.1:3470",
    "http://localhost:3470"
  ]
} as const;
