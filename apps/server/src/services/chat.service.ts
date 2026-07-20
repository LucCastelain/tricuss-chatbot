import { Injectable } from "@nestjs/common";

import { ChatDto, CreateChatDto } from "../dtos/chat.dto";
import { ChatQuery } from "../queries/chat.query";
import { MessageService } from "./message.service";
import { PrismaService } from "./prisma.service";

@Injectable()
export class ChatService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly messageService: MessageService,
  ) {}

  async getChats(query: ChatQuery): Promise<ChatDto[]> {
    return this.prismaService.chat.findMany({
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
      },
      where: {
        title: query.title,
      },
      take: query.take,
      skip: query.cursor !== null && query.cursor !== undefined ? 1 : 0,
      cursor:
        query.cursor !== null && query.cursor !== undefined ? { id: query.cursor } : undefined,
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async getChatById(id: number): Promise<ChatDto> {
    return this.prismaService.chat.findUniqueOrThrow({
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
      },
      where: {
        id: id,
      },
    });
  }

  async createChat(createChatDto: CreateChatDto): Promise<ChatDto> {
    const result = await this.prismaService.chat.create({
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
      },
      data: {
        title: createChatDto.firstMessage,
      },
    });

    await this.messageService.sendMessage(result.id, { content: createChatDto.firstMessage });

    return result;
  }

  async deleteChat(id: number): Promise<void> {
    await this.prismaService.chat.delete({
      where: { id: id },
    });
  }
}
