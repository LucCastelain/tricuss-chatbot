import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER } from "@nestjs/core";

import { ChatController } from "../controllers/chat.controller";
import { HealthController } from "../controllers/health.controller";
import { MessageController } from "../controllers/message.controller";
import { PrismaExceptionFilter } from "../filters/prisma-exception.filter";
import { ChatService } from "../services/chat.service";
import { MessageService } from "../services/message.service";
import { NvidiaService } from "../services/nvidia.service";
import { PrismaService } from "../services/prisma.service";

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [ChatController, MessageController, HealthController],
  providers: [
    ChatService,
    MessageService,
    NvidiaService,
    PrismaService,
    { provide: APP_FILTER, useClass: PrismaExceptionFilter },
  ],
})
export class AppModule {}
