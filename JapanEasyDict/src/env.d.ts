/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  readonly VITE_AUTH_ENDPOINT: string
  readonly VITE_WORDS_ENDPOINT: string
  readonly VITE_KANJI_ENDPOINT: string
  readonly VITE_EXAMPLES_ENDPOINT: string
  readonly VITE_PART_OF_SPEECH_ENDPOINT: string
  readonly VITE_SAVED_WORDS_ENDPOINT: string
  readonly VITE_WORD_VIEWS_ENDPOINT: string
  // có thể thêm các biến khác nếu cần
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
