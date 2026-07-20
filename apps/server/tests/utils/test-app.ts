import { ClassSerializerInterceptor, ValidationPipe } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { FastifyAdapter, NestFastifyApplication } from "@nestjs/platform-fastify";
import { Test } from "@nestjs/testing";

import { AppModule } from "../../src/app/app.module";
import { NvidiaService } from "../../src/services/nvidia.service";
import { PrismaService } from "../../src/services/prisma.service";
import { nvidiaServiceMock } from "../mocks/nvidia.service.mock";
import { PrismaMock, createPrismaMock } from "../mocks/prisma.service.mock";

export interface TestApp {
  app: NestFastifyApplication;
  prisma: PrismaMock;
  nvidia: typeof nvidiaServiceMock;
}

// Boots the real AppModule (true e2e: real routing, pipes, interceptors) with
// only the two I/O boundaries mocked: NvidiaService (no external API) and
// PrismaService (no database). Global config mirrors src/index.ts.
export async function createTestApp(): Promise<TestApp> {
  const prisma = createPrismaMock();

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(NvidiaService)
    .useValue(nvidiaServiceMock)
    .overrideProvider(PrismaService)
    .useValue(prisma)
    .compile();

  const app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  app.setGlobalPrefix("/server");
  app.useGlobalPipes(
    new ValidationPipe({ disableErrorMessages: true, transform: true, whitelist: true }),
  );
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  await app.init();
  await app.getHttpAdapter().getInstance().ready();

  return { app, prisma, nvidia: nvidiaServiceMock };
}
