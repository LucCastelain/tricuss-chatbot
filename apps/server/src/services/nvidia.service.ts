import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

// This type is only for communicating with AI model not with a hypothetic frontend, thus it is not in the dtos
export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export class NvidiaApiError extends Error {
  constructor(
    message: string,
    public readonly code: number,
  ) {
    super(message);
    this.name = "NvidiaApiError";
  }
}

@Injectable()
export class NvidiaService {
  private readonly logger = new Logger(NvidiaService.name);

  constructor(private readonly configService: ConfigService) {}

  async getCompletion(messages: ChatMessage[]): Promise<string> {
    const baseUrl = this.configService.get<string>("NVIDIA_BASE_URL");
    const apiKey = this.configService.get<string>("NVIDIA_API_KEY");
    const model = this.configService.get<string>("NVIDIA_MODEL");

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.7,
        max_tokens: 1024,
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      this.logger.error(`NVIDIA API error ${response.status}: ${errorBody}`);
      throw new NvidiaApiError(`NVIDIA API returned ${response.status}`, response.status);
    }

    const data = (await response.json()) as {
      choices: { message: { content: string } }[];
    };

    return data.choices[0]?.message?.content ?? "";
  }
}
