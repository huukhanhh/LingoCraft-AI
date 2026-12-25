/// <reference types="vite/client" />

/** Biến VITE_* nằm trong bundle trình duyệt: chỉ giá trị công khai (apps/web/.env.example). */
interface ImportMetaEnv {
  readonly VITE_FIREBASE_CONFIG?: string;
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  readonly VITE_FIREBASE_AUTH_EMULATOR_HOST?: string;
}
