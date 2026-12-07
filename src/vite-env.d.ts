/// <reference types="vite/client" />

// Typed access to import.meta.env. Keep in sync with .env.example and src/config.ts.
interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string
  readonly VITE_API_BASE_URL?: string
  readonly VITE_PAGE_SIZE?: string
  readonly VITE_TOKEN_REFRESH_LEEWAY_SECONDS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
