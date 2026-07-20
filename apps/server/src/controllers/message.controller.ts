import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";

import { CreateMessageDto, MessageDto } from "../dtos/message.dto";
import { CursorPaginationQuery } from "../queries/cursor-pagination.query";
import { MessageService } from "../services/message.service";

@ApiTags("Messages")
@Controller("/chats/:chatId/messages")
export class MessageController {
  constructor(private readonly messageService: MessageService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get messages of a chat" })
  @ApiOkResponse({ type: [MessageDto] })
  async getChatMessages(
    @Param("chatId", ParseIntPipe) chatId: number,
    @Query() query: CursorPaginationQuery,
  ): Promise<MessageDto[]> {
    return this.messageService.getChatMessages(chatId, query);
  }

  @Get("/:msgId")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a chat specific message" })
  @ApiOkResponse({ type: MessageDto })
  async getChatById(
    @Param("chatId", ParseIntPipe) chatId: number,
    @Param("msgId", ParseIntPipe) msgId: number,
  ): Promise<MessageDto> {
    return this.messageService.getMessageById(chatId, msgId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create new message to LLM and get an answer" })
  @ApiOkResponse({ type: MessageDto })
  async sendMessage(
    @Param("chatId", ParseIntPipe) chatId: number,
    @Body() createMessageDto: CreateMessageDto,
  ): Promise<MessageDto> {
    return this.messageService.sendMessage(chatId, createMessageDto);
  }
}
