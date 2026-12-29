import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { vi } from 'vitest';
import { Blob as NodeBlob } from 'node:buffer';

// Use Node's native Blob so fake-indexeddb structuredClone preserves Blob prototype & arrayBuffer()
Object.defineProperty(globalThis, 'Blob', {
  writable: true,
  value: NodeBlob,
});

// Mock matchMedia for jsdom
if (typeof window !== 'undefined' && !window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

// Deterministic URL.createObjectURL / revokeObjectURL spies in tests
let blobCounter = 0;
URL.createObjectURL = vi.fn(() => `blob:test-${++blobCounter}`);
URL.revokeObjectURL = vi.fn();
