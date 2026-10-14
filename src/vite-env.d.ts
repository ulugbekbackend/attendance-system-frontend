/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend manzili, masalan http://localhost:8000. Bo'sh — panel bilan bir domen. */
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
