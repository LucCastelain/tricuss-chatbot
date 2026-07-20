import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsDateString, IsEnum, IsNumber, IsString } from "class-validator";

import { Message } from "../../prisma/client/generated/prisma/client.js";
import { MessageStatus, SentBy } from "../../prisma/client/generated/prisma/enums.js";

export class CreateMessageDto implements Omit<
  Message,
  "id" | "status" | "sentBy" | "errorCode" | "errorMessage" | "chatId" | "createdAt"
> {
  @ApiProperty({ description: "Message content" })
  @IsString()
  content!: string;
}

export class MessageDto extends CreateMessageDto {
  @ApiProperty({ description: "Message identifier" })
  @IsNumber()
  id!: number;

  @ApiProperty({ description: "Status of the message" })
  @IsEnum(MessageStatus)
  @Transform(({ value }) => MessageStatus[value as unknown as keyof typeof MessageStatus])
  status!: MessageStatus;

  @ApiProperty({ description: "Who sent the message" })
  @IsEnum(SentBy)
  @Transform(({ value }) => SentBy[value as unknown as keyof typeof SentBy])
  sentBy!: SentBy;

  @ApiProperty({ description: "Date when message was created" })
  @IsDateString()
  createdAt!: Date;
}
