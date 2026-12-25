const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z
    .string()
    .trim()
    .min(1, 'MONGODB_URI is required')
    .default('mongodb://127.0.0.1:27017/sparelink'),
  JWT_SECRET: z
    .string()
    .trim()
    .min(16, 'JWT_SECRET must be at least 16 characters')
    .default('sparelink_dev_jwt_secret_change_in_production_2026'),
  JWT_EXPIRES_IN: z.string().trim().min(1).default('7d'),
  CLIENT_ORIGIN: z.string().trim().default('http://localhost:3000,http://localhost:5173'),
  GEMINI_API_KEY: z.string().trim().optional().default(''),
  GEMINI_MODEL: z.string().trim().default('gemini-3.5-flash-lite'),
  CLOUDINARY_CLOUD_NAME: z.string().trim().optional().default(''),
  CLOUDINARY_API_KEY: z.string().trim().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().trim().optional().default(''),
  SMTP_HOST: z.string().trim().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_USER: z.string().trim().optional().default(''),
  SMTP_PASS: z.string().trim().optional().default(''),
  SMTP_FROM: z.string().trim().optional().default(''),
  ADMIN_NAME: z.string().trim().optional().default('SpareLink System Admin'),
  ADMIN_EMAIL: z.string().trim().toLowerCase().optional().default(''),
  ADMIN_PASSWORD: z.string().optional().default(''),
  PAYMENT_GATEWAY_PROVIDER: z.enum(['sandbox', 'razorpay']).optional().default('sandbox'),
  RAZORPAY_KEY_ID: z.string().trim().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().trim().optional().default(''),
  SPAREBUCKS_WEBHOOK_SECRET: z.string().trim().optional().default(''),
  SPAREBUCKS_ENCRYPTION_KEY: z.string().trim().optional().default(''),
  SPAREBUCKS_ALLOW_BUYER_SELF_APPROVAL: z.enum(['true', 'false']).optional().default('false'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');
  throw new Error(`Invalid environment configuration: ${issues}`);
}

const env = parsed.data;

if (env.NODE_ENV === 'production') {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI must be explicitly set in production');
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be explicitly set (>= 32 chars) in production');
  }
}

const isCloudinaryConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
);

const isSmtpConfigured = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

module.exports = {
  ...env,
  isCloudinaryConfigured,
  isSmtpConfigured,
  isAiConfigured: Boolean(env.GEMINI_API_KEY),
};
