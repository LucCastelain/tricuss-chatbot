import { defineConfig } from "tsup";
import swc from "unplugin-swc";

// NestJS DI needs `emitDecoratorMetadata`, which esbuild (tsup's bundler) can't
// produce. Run sources through SWC first so `design:paramtypes` metadata is emitted.
export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  target: "es2022",
  esbuildPlugins: [
    swc.esbuild({
      jsc: {
        parser: { syntax: "typescript", decorators: true },
        transform: { legacyDecorator: true, decoratorMetadata: true },
        keepClassNames: true,
        target: "es2022",
      },
    }),
  ],
});
