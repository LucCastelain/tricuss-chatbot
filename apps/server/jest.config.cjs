/** @type {import('jest').Config} */
// SWC transforms TS -> CommonJS with decorator metadata (design:paramtypes),
// which NestJS DI needs — same jsc config as tsup.config.ts. Running as CJS
// sidesteps the project's ESM setup for tests.
module.exports = {
  rootDir: ".",
  testEnvironment: "node",
  testMatch: ["<rootDir>/tests/**/*.e2e-spec.ts"],
  setupFiles: ["<rootDir>/tests/setup.ts"],
  moduleFileExtensions: ["ts", "js", "json"],
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
  transform: {
    "^.+\\.(t|j)s$": [
      "@swc/jest",
      {
        jsc: {
          parser: { syntax: "typescript", decorators: true },
          transform: { legacyDecorator: true, decoratorMetadata: true },
          keepClassNames: true,
          target: "es2022",
        },
      },
    ],
  },
};
