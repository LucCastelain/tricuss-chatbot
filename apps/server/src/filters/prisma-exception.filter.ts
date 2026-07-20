import { ArgumentsHost, Catch, NotFoundException } from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";

// Prisma's findUniqueOrThrow / delete throw P2025 ("record not found"). Without
// this, Nest maps them to 500. Translate P2025 -> 404 and let everything else
// fall through to the default handler untouched.
@Catch()
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    if (this.isRecordNotFound(exception)) {
      super.catch(new NotFoundException("Resource not found"), host);
      return;
    }
    super.catch(exception, host);
  }

  private isRecordNotFound(exception: unknown): boolean {
    return (
      typeof exception === "object" &&
      exception !== null &&
      (exception as { code?: string }).code === "P2025"
    );
  }
}
