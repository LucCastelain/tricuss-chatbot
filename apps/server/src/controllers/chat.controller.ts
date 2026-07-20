import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";

import { ChatDto, CreateChatDto } from "../dtos/chat.dto";
import { ChatQuery } from "../queries/chat.query";
import { ChatService } from "../services/chat.service";

@ApiTags("Chats")
@Controller("/chats")
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get all the chats" })
  @ApiOkResponse({ type: [ChatDto] })
  async getChats(@Query() query: ChatQuery): Promise<ChatDto[]> {
    return this.chatService.getChats(query);
  }

  @Get("/:id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a chat by its id" })
  @ApiOkResponse({ type: ChatDto })
  async getChatById(@Param("id", ParseIntPipe) id: number): Promise<ChatDto> {
    return this.chatService.getChatById(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a new chat" })
  @ApiOkResponse({ type: ChatDto })
  async createChat(@Body() createChatDto: CreateChatDto): Promise<ChatDto> {
    return this.chatService.createChat(createChatDto);
  }

  @Delete("/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a chat" })
  async deleteChat(@Param("id", ParseIntPipe) id: number): Promise<void> {
    return this.chatService.deleteChat(id);
  }
}
