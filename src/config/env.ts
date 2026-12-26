import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();


const cookieSecureSchema = z.preprocess((value) => {
  if (value === undefined || value === "") return undefined;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return value;
}, z.boolean().optional());

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  DIRECT_URL: z.string().min(1).optional(),
  ADMIN_EMAIL: z.string().min(1, "ADMIN_EMAIL is required"),
  ADMIN_PASSWORD: z.string().min(1, "ADMIN_PASSWORD is required"),
  JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),
  MAX_ATTACHMENT_SIZE_MB: z.coerce.number().default(10),
  STORAGE_PROVIDER: z.enum(['local', 'cloudinary']).default('local'),
  LOCAL_UPLOAD_PATH: z.string().default('./uploads'),

  // Used for invitation accept links and CORS. Keep it as the public origin of
  // the frontend, for example https://fms.example.com.
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),

  // Refresh-token cookie settings. Keep the default "strict" for same-site
  // deployments. For cross-site frontend/backend deployments (different site),
  // set COOKIE_SAME_SITE=none and COOKIE_SECURE=true over HTTPS.
  COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("strict"),
  COOKIE_SECURE: cookieSecureSchema,
  COOKIE_DOMAIN: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().trim().min(1).optional(),
  ),

  // Optional SMTP delivery. When SMTP_HOST is omitted, invitations are still
  // created and the API returns the accept link for manual sharing.
  SMTP_HOST: z.string().trim().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform(
      (value) => value === true || String(value).toLowerCase() === 'true',
    ),
  SMTP_USER: z.string().trim().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().trim().min(1).default('FMS <no-reply@fms.local>'),
  // Required only when STORAGE_PROVIDER=cloudinary. The validation below
  // fails startup instead of silently falling back to local disk.
  CLOUDINARY_CLOUD_NAME: z.string().trim().min(1).optional(),
  CLOUDINARY_API_KEY: z.string().trim().min(1).optional(),
  CLOUDINARY_API_SECRET: z.string().trim().min(1).optional(),
  CLOUDINARY_FOLDER: z.string().trim().min(1).default('fms'),

  REDIS_URL: z.string().trim().min(1).default('redis://localhost:6379'),
}).superRefine((data, ctx) => {
  if (data.COOKIE_SAME_SITE === "none" && data.COOKIE_SECURE === false) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["COOKIE_SECURE"],
      message: "COOKIE_SECURE must be true when COOKIE_SAME_SITE=none",
    });
  }

  if (data.STORAGE_PROVIDER !== 'cloudinary') return;

  const requiredCloudinaryValues = [
    ['CLOUDINARY_CLOUD_NAME', data.CLOUDINARY_CLOUD_NAME],
    ['CLOUDINARY_API_KEY', data.CLOUDINARY_API_KEY],
    ['CLOUDINARY_API_SECRET', data.CLOUDINARY_API_SECRET],
  ] as const;

  for (const [key, value] of requiredCloudinaryValues) {
    if (!value) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [key],
        message: `${key} is required when STORAGE_PROVIDER=cloudinary`,
      });
    }
  }
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment variables");
}

const cookieSameSite = parsed.data.COOKIE_SAME_SITE;
const cookieSecure =
  parsed.data.COOKIE_SECURE ??
  (cookieSameSite === "none" ? true : process.env.NODE_ENV === "production");

export const envConfig = {
  databaseUrl: parsed.data.DATABASE_URL,
  adminEmail: parsed.data.ADMIN_EMAIL,
  adminPassword: parsed.data.ADMIN_PASSWORD,
  jwtSecret: parsed.data.JWT_SECRET,
  MAX_ATTACHMENT_SIZE_MB: parsed.data.MAX_ATTACHMENT_SIZE_MB,
  STORAGE_PROVIDER: parsed.data.STORAGE_PROVIDER,
  LOCAL_UPLOAD_PATH: parsed.data.LOCAL_UPLOAD_PATH,
  frontendUrl: parsed.data.FRONTEND_URL.replace(/\/+$/, ''),
  cookieSameSite,
  cookieSecure,
  cookieDomain: parsed.data.COOKIE_DOMAIN,
  smtpHost: parsed.data.SMTP_HOST,
  smtpPort: parsed.data.SMTP_PORT,
  smtpSecure: parsed.data.SMTP_SECURE,
  smtpUser: parsed.data.SMTP_USER,
  smtpPass: parsed.data.SMTP_PASS,
  mailFrom: parsed.data.MAIL_FROM,
  cloudinaryCloudName: parsed.data.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: parsed.data.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: parsed.data.CLOUDINARY_API_SECRET,
  cloudinaryFolder: parsed.data.CLOUDINARY_FOLDER,
  redisUrl: parsed.data.REDIS_URL,
};

