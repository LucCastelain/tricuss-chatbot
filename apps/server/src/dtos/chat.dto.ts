import { ApiProperty } from "@nestjs/swagger";
import { IsDateString, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

import { Chat } from "../../prisma/client/generated/prisma/client.js";

export class ChatDto implements Omit<Chat, "messages"> {
  @ApiProperty({ description: "Chat identifier" })
  @IsNumber()
  id!: number;

  @ApiProperty({ description: "Chat title" })
  @IsString()
  @IsOptional()
  title!: string | null;

  @ApiProperty({ description: "Date when chat was created" })
  @IsDateString()
  createdAt!: Date;

  @ApiProperty({ description: "Date when chat was last updated" })
  @IsDateString()
  @IsOptional()
  updatedAt!: Date | null;
}

export class CreateChatDto {
  @ApiProperty({ description: "First message of the chat" })
  @IsString()
  @IsNotEmpty()
  firstMessage!: string;
}
