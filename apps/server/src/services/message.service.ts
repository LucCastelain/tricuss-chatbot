import { Injectable } from "@nestjs/common";

import { MessageStatus, SentBy } from "../../prisma/client/generated/prisma/enums.js";
import { CreateMessageDto, MessageDto } from "../dtos/message.dto";
import { CursorPaginationQuery } from "../queries/cursor-pagination.query";
import { ChatMessage, NvidiaApiError, NvidiaService } from "./nvidia.service";
import { PrismaService } from "./prisma.service";

@Injectable()
export class MessageService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly nvidiaService: NvidiaService,
  ) {}

  async getChatMessages(chatId: number, query: CursorPaginationQuery): Promise<MessageDto[]> {
    return this.prismaService.message.findMany({
      select: {
        id: true,
        content: true,
        status: true,
        sentBy: true,
        createdAt: true,
      },
      where: {
        chat: {
          id: chatId,
        },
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

  async getMessageById(chatId: number, msgId: number): Promise<MessageDto> {
    return this.prismaService.message.findUniqueOrThrow({
      select: {
        id: true,
        content: true,
        status: true,
        sentBy: true,
        createdAt: true,
      },
      where: {
        chat: { id: chatId },
        id: msgId,
      },
    });
  }

  async sendMessage(chatId: number, createMessageDto: CreateMessageDto): Promise<MessageDto> {
    // First, check if chat exists
    await this.prismaService.chat.findUniqueOrThrow({
      where: {
        id: chatId,
      },
    });

    // If chat exist, it continues and stores user message with PENDING status
    const result = await this.prismaService.message.create({
      data: {
        content: createMessageDto.content,
        status: MessageStatus.PENDING,
        sentBy: SentBy.USER,
        chatId: chatId,
      },
    });

    await this.prismaService.chat.update({
      data: {
        updatedAt: new Date(),
      },
      where: {
        id: chatId,
      },
    });

    // Then build history of the chat
    const chatHistory = await this.prismaService.message.findMany({
      where: { chatId: chatId },
      orderBy: { createdAt: "asc" },
      select: { content: true, sentBy: true },
    });

    const chat: ChatMessage[] = [
      { role: "system", content: "You are a helpful assistant." },
      ...chatHistory.map((msg) => ({
        role: msg.sentBy === SentBy.USER ? ("user" as const) : ("assistant" as const),
        content: msg.content,
      })),
    ];

    // finally, ask NVIDIA's model, store answer and update user message
    let answer: string;
    try {
      answer = await this.nvidiaService.getCompletion(chat);
    } catch (error) {
      const [, errorMessage] = await this.prismaService.$transaction([
        this.prismaService.message.update({
          data: {
            status: MessageStatus.FAILED,
          },
          where: {
            id: result.id,
          },
        }),
        this.prismaService.message.create({
          select: {
            id: true,
            content: true,
            status: true,
            sentBy: true,
            createdAt: true,
          },
          data: {
            content: "Answer could not be generated and retrieved.",
            status: MessageStatus.FAILED,
            sentBy: SentBy.AI,
            errorMessage: error instanceof Error ? error.message : "Unknown error",
            errorCode: error instanceof NvidiaApiError ? String(error.code) : null,
            chatId: chatId,
          },
        }),
      ]);
      return errorMessage;
    }

    const [, aiMessage] = await this.prismaService.$transaction([
      this.prismaService.message.update({
        data: {
          status: MessageStatus.COMPLETED,
        },
        where: {
          id: result.id,
        },
      }),
      this.prismaService.message.create({
        select: {
          id: true,
          content: true,
          status: true,
          sentBy: true,
          createdAt: true,
        },
        data: {
          content: answer,
          status: MessageStatus.COMPLETED,
          sentBy: SentBy.AI,
          chatId: chatId,
        },
      }),
    ]);

    return aiMessage;
  }
}
