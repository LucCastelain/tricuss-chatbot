import { NvidiaApiError } from "../src/services/nvidia.service";
import { MOCK_AI_ANSWER, resetNvidiaMock } from "./mocks/nvidia.service.mock";
import { TestApp, createTestApp } from "./utils/test-app.js";

describe("MessageController (e2e)", () => {
  let ctx: TestApp;

  const message = {
    id: 5,
    content: "Hi",
    status: "COMPLETED",
    sentBy: "USER",
    createdAt: new Date("2026-07-19T00:00:00.000Z"),
  };

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    resetNvidiaMock();
  });

  describe("getChatMessages", () => {
    it("GET /server/chats/:chatId/messages - returns messages", async () => {
      ctx.prisma.message.findMany.mockResolvedValue([message]);

      const res = await ctx.app.inject({ method: "GET", url: "/server/chats/1/messages" });

      expect(res.statusCode).toBe(200);
      expect(res.json()).toMatchObject([{ id: 5, content: "Hi" }]);
      expect(ctx.prisma.message.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { chat: { id: 1 } } }),
      );
    });

    it("GET /server/chats/:chatId/messages - forwards take/cursor as pagination args", async () => {
      ctx.prisma.message.findMany.mockResolvedValue([]);

      const res = await ctx.app.inject({
        method: "GET",
        url: "/server/chats/1/messages?take=5&cursor=3",
      });

      expect(res.statusCode).toBe(200);
      expect(ctx.prisma.message.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 5, skip: 1, cursor: { id: 3 } }),
      );
    });
  });

  describe("getMessageById", () => {
    it("GET /server/chats/:chatId/messages/:msgId - returns one message", async () => {
      ctx.prisma.message.findUniqueOrThrow.mockResolvedValue(message);

      const res = await ctx.app.inject({ method: "GET", url: "/server/chats/1/messages/5" });

      expect(res.statusCode).toBe(200);
      expect(res.json()).toMatchObject({ id: 5, content: "Hi" });
      expect(ctx.prisma.message.findUniqueOrThrow).toHaveBeenCalledWith(
        expect.objectContaining({ where: { chat: { id: 1 }, id: 5 } }),
      );
    });

    it("GET /server/chats/:chatId/messages/:msgId - returns 404 when the message does not exist", async () => {
      ctx.prisma.message.findUniqueOrThrow.mockRejectedValue(
        Object.assign(new Error("No Message found"), { code: "P2025" }),
      );

      const res = await ctx.app.inject({ method: "GET", url: "/server/chats/1/messages/999" });

      expect(res.statusCode).toBe(404);
    });
  });

  describe("sendMessage", () => {
    it("POST /server/chats/:chatId/messages - stores the AI answer on success", async () => {
      ctx.prisma.message.findMany.mockResolvedValue([]);
      ctx.prisma.message.update.mockResolvedValue({});
      ctx.prisma.chat.update.mockResolvedValue({});
      ctx.prisma.message.create.mockResolvedValueOnce({ id: 20 }).mockResolvedValueOnce({
        id: 21,
        content: MOCK_AI_ANSWER,
        status: "COMPLETED",
        sentBy: "AI",
        createdAt: new Date("2026-07-19T00:00:00.000Z"),
      });

      const res = await ctx.app.inject({
        method: "POST",
        url: "/server/chats/1/messages",
        payload: { content: "Hello" },
      });

      expect(res.statusCode).toBe(201);
      expect(res.json()).toMatchObject({
        content: MOCK_AI_ANSWER,
        status: "COMPLETED",
        sentBy: "AI",
      });
      expect(ctx.nvidia.getCompletion).toHaveBeenCalledTimes(1);
      expect(ctx.prisma.message.update).toHaveBeenCalledTimes(1);
      expect(ctx.prisma.chat.update).toHaveBeenCalledWith({
        data: { updatedAt: expect.any(Date) },
        where: { id: 1 },
      });
    });

    it("POST /server/chats/:chatId/messages - persists FAILED + errorCode on NvidiaApiError", async () => {
      ctx.prisma.message.findMany.mockResolvedValue([]);
      ctx.prisma.message.create.mockResolvedValueOnce({ id: 30 }).mockResolvedValueOnce({
        id: 31,
        content: "Answer could not be generated and retrieved.",
        status: "FAILED",
        sentBy: "AI",
        createdAt: new Date("2026-07-19T00:00:00.000Z"),
      });
      ctx.nvidia.getCompletion.mockRejectedValueOnce(
        new NvidiaApiError("NVIDIA API returned 429", 429),
      );

      const res = await ctx.app.inject({
        method: "POST",
        url: "/server/chats/1/messages",
        payload: { content: "Hello" },
      });

      expect(res.statusCode).toBe(201);
      expect(res.json()).toMatchObject({ status: "FAILED", sentBy: "AI" });

      const failedCreateArgs = ctx.prisma.message.create.mock.calls[1][0];
      expect(failedCreateArgs.data).toMatchObject({
        status: "FAILED",
        errorMessage: "NVIDIA API returned 429",
        errorCode: "429",
      });
    });

    it("POST /server/chats/:chatId/messages - rejects a body missing content", async () => {
      const res = await ctx.app.inject({
        method: "POST",
        url: "/server/chats/1/messages",
        payload: {},
      });

      expect(res.statusCode).toBe(400);
      expect(ctx.prisma.message.create).not.toHaveBeenCalled();
    });
  });
});
