import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// 테스트 간 DOM 이 남지 않도록 정리한다.
afterEach(() => {
  cleanup()
})

// jsdom 에 없는 브라우저 API 를 채운다. Radix UI 컴포넌트가 이 둘을 참조한다.
if (!window.matchMedia) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
}

if (!window.ResizeObserver) {
  window.ResizeObserver = vi.fn().mockImplementation(() => ({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  }))
}

/*
 * Node 25+ 는 전역 `localStorage` 게터를 자체로 갖고 있고, `--localstorage-file` 없이는 undefined 를 준다.
 * jsdom 환경이 채워 주는 값보다 이쪽이 먼저 잡혀 `localStorage.removeItem` 이 터진다(로컬 Node 26).
 * 비어 있을 때만 메모리 구현으로 채우므로 Node 24(CI)에서는 아무 영향이 없다.
 */
const createMemoryStorage = (): Storage => {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, String(value)),
  }
}

for (const name of ['localStorage', 'sessionStorage'] as const) {
  if (!globalThis[name]) {
    Object.defineProperty(globalThis, name, {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    })
  }
}
