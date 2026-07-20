import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsString } from "class-validator";

import { CursorPaginationQuery } from "./cursor-pagination.query";

export class ChatQuery extends CursorPaginationQuery {
  @ApiProperty({ description: "Get chat by its title" })
  @IsOptional()
  @IsString()
  title?: string;
}
