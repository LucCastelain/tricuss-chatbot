// NestJS DI relies on decorator metadata read via reflect-metadata; ensure the
// polyfill is loaded once before any spec constructs the DI container.
import "reflect-metadata";
