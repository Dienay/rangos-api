export default {
  roots: ['<rootDir>/src', '<rootDir>/tests'],
  testMatch: ['**/__tests__/**/*.ts', '**/*.test.ts', '**/*.spec.ts'],
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        tsconfig: './tsconfig.test.json'
      }
    ]
  },
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  // Mirrors the "@/*" path alias in tsconfig.json. It is written here instead of imported,
  // because importing JSON from this file fails when Node loads it as an ES module (Node 22.18+).
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1'
  }
};
