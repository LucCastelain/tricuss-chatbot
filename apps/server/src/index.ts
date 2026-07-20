import { ClassSerializerInterceptor, LogLevel, ValidationPipe } from "@nestjs/common";
import { NestFactory, Reflector } from "@nestjs/core";
import { FastifyAdapter, NestFastifyApplication } from "@nestjs/platform-fastify";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import * as process from "node:process";

import { AppModule } from "./app/app.module";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter(), {
    logger: [(process.env.API_LOG_LEVEL as LogLevel) ?? "log"],
  });

  app.setGlobalPrefix("/server");

  const options = new DocumentBuilder().setTitle("Nest API Documentation").addBearerAuth().build();

  const document = SwaggerModule.createDocument(app, options);

  SwaggerModule.setup(`/server/swagger`, app, document);

  const validationPipe = new ValidationPipe({
    disableErrorMessages: true,
    transform: true,
    whitelist: true,
  });
  app.useGlobalPipes(validationPipe);

  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  app.enableShutdownHooks();

  await app.listen("3000", "0.0.0.0");
}

void bootstrap();
