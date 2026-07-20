import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsNumber, IsOptional } from "class-validator";

export class CursorPaginationQuery {
  @ApiProperty({ description: "Start to get elements from cursor value" })
  @IsOptional()
  @IsNumber()
  @Transform((value) => Number(value.value))
  cursor?: number;

  @ApiProperty({ description: "Number of element to get" })
  @IsOptional()
  @IsNumber()
  @Transform((value) => Number(value.value))
  take?: number = 20;
}
