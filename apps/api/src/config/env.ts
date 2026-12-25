import { z } from 'zod';

/**
 * Biến môi trường của API — 04-architecture/software-architecture.md §7.
 * US-SETUP-01-AC03: thiếu biến bắt buộc thì dừng, báo TÊN biến, không in GIÁ TRỊ.
 * Story nào cần biến mới thì thêm vào schema này và .env.example trong cùng PR.
 */
const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    GEMINI_API_KEY: z.string().min(1).optional(),
    GEMINI_MODEL: z
      .string()
      .regex(/^[a-zA-Z0-9.-]+$/)
      .optional(),
    // DEC-15: tìm vị trí địa điểm. Đổi sang máy chủ Nominatim khác mà không sửa code.
    NOMINATIM_URL: z.url().default('https://nominatim.openstreetmap.org'),
    AI_DAILY_LIMIT: z.coerce.number().int().positive().default(5),
    WEB_ORIGIN: z.url(),
    PORT: z.coerce.number().int().positive().default(3001),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'silent']).default('info'),
    APP_VERSION: z.string().default('0.1.0'),
    // US-SETUP-02: Firebase Admin SDK. Production cần service account (JSON một dòng);
    // máy mình và CI dùng Emulator (đặt FIREBASE_AUTH_EMULATOR_HOST).
    FIREBASE_PROJECT_ID: z.string().min(1).default('demo-trekmate'),
    FIREBASE_SERVICE_ACCOUNT: z.string().min(1).optional(),
    FIREBASE_AUTH_EMULATOR_HOST: z.string().min(1).optional(),
    FIRESTORE_EMULATOR_HOST: z.string().min(1).optional(),
    // US-AUTH-02: gửi OTP qua SMTP (ADR-04, DEC-10). Production bắt buộc đủ 4 biến; máy mình bỏ trống
    // thì mã OTP in ra terminal (services/mail/mailer.ts).
    SMTP_HOST: z.string().min(1).optional(),
    SMTP_PORT: z.coerce.number().int().positive().max(65535).default(465),
    SMTP_USER: z.string().min(1).optional(),
    SMTP_PASS: z.string().min(1).optional(),
    MAIL_FROM: z.string().min(1).optional(),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' && env.FIRESTORE_EMULATOR_HOST)
      ctx.addIssue({ code: 'custom', path: ['FIRESTORE_EMULATOR_HOST'], message: 'forbidden' });
    if (env.NODE_ENV === 'test') return; // test tự truyền bản giả qua createApp({ deps })
    if (!env.FIREBASE_SERVICE_ACCOUNT && !env.FIREBASE_AUTH_EMULATOR_HOST) {
      ctx.addIssue({ code: 'custom', path: ['FIREBASE_SERVICE_ACCOUNT'], message: 'required' });
    }
    if (env.NODE_ENV === 'production' && env.FIREBASE_AUTH_EMULATOR_HOST) {
      // Không bao giờ để production tin token của Emulator.
      ctx.addIssue({ code: 'custom', path: ['FIREBASE_AUTH_EMULATOR_HOST'], message: 'forbidden' });
    }
    if (env.NODE_ENV === 'production') {
      for (const name of ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM'] as const) {
        if (!env[name]) ctx.addIssue({ code: 'custom', path: [name], message: 'required' });
      }
    }
    if (env.FIREBASE_SERVICE_ACCOUNT && !isJsonObject(env.FIREBASE_SERVICE_ACCOUNT)) {
      ctx.addIssue({ code: 'custom', path: ['FIREBASE_SERVICE_ACCOUNT'], message: 'invalid' });
    }
  });

function isJsonObject(text: string): boolean {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === 'object' && value !== null;
  } catch {
    return false;
  }
}

export type Env = z.infer<typeof envSchema>;

export class EnvError extends Error {
  constructor(public readonly variables: string[]) {
    super(`Thiếu hoặc sai biến môi trường: ${variables.join(', ')}. Xem apps/api/.env.example.`);
    this.name = 'EnvError';
  }
}

export function loadEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const names = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))];
    throw new EnvError(names);
  }
  return result.data;
}
