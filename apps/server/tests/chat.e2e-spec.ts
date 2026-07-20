import { resetNvidiaMock } from "./mocks/nvidia.service.mock";
import { TestApp, createTestApp } from "./utils/test-app.js";

describe("ChatController (e2e)", () => {
  let ctx: TestApp;

  const chat = {
    id: 1,
    title: "Hello world",
    createdAt: new Date("2026-07-19T00:00:00.000Z"),
    updatedAt: null,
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

  describe("getChats", () => {
    it("GET /server/chats - returns the list of chats", async () => {
      ctx.prisma.chat.findMany.mockResolvedValue([chat]);

      const res = await ctx.app.inject({ method: "GET", url: "/server/chats" });

      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual([
        { ...chat, createdAt: "2026-07-19T00:00:00.000Z", updatedAt: null },
      ]);
      expect(ctx.prisma.chat.findMany).toHaveBeenCalledTimes(1);
    });

    it("GET /server/chats - forwards take/cursor as pagination args", async () => {
      ctx.prisma.chat.findMany.mockResolvedValue([]);

      const res = await ctx.app.inject({ method: "GET", url: "/server/chats?take=5&cursor=3" });

      expect(res.statusCode).toBe(200);
      expect(ctx.prisma.chat.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 5, skip: 1, cursor: { id: 3 } }),
      );
    });
  });

  describe("getChatById", () => {
    it("GET /server/chats/:id - returns a single chat", async () => {
      ctx.prisma.chat.findUniqueOrThrow.mockResolvedValue(chat);

      const res = await ctx.app.inject({ method: "GET", url: "/server/chats/1" });

      expect(res.statusCode).toBe(200);
      expect(res.json()).toMatchObject({ id: 1, title: "Hello world" });
      expect(ctx.prisma.chat.findUniqueOrThrow).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 1 } }),
      );
    });

    it("GET /server/chats/:id - returns 404 when the chat does not exist", async () => {
      ctx.prisma.chat.findUniqueOrThrow.mockRejectedValue(
        Object.assign(new Error("No Chat found"), { code: "P2025" }),
      );

      const res = await ctx.app.inject({ method: "GET", url: "/server/chats/999" });

      expect(res.statusCode).toBe(404);
    });
  });

  describe("createChat", () => {
    it("POST /server/chats - creates a chat and triggers the first message", async () => {
      ctx.prisma.chat.create.mockResolvedValue(chat);
      ctx.prisma.chat.findUniqueOrThrow.mockResolvedValue(chat);
      ctx.prisma.message.create.mockResolvedValueOnce({ id: 10 }).mockResolvedValueOnce({ id: 11 });
      ctx.prisma.message.findMany.mockResolvedValue([]);
      ctx.prisma.message.update.mockResolvedValue({});

      const res = await ctx.app.inject({
        method: "POST",
        url: "/server/chats",
        payload: { firstMessage: "Hello world" },
      });

      expect(res.statusCode).toBe(201);
      expect(res.json()).toMatchObject({ id: 1, title: "Hello world" });
      expect(ctx.prisma.chat.create).toHaveBeenCalledTimes(1);
      expect(ctx.nvidia.getCompletion).toHaveBeenCalledTimes(1);
    });

    it("POST /server/chats - rejects when body not correct", async () => {
      const res = await ctx.app.inject({
        method: "POST",
        url: "/server/chats",
        payload: {},
      });

      expect(res.statusCode).toBe(400);
      expect(ctx.prisma.chat.create).not.toHaveBeenCalled();
    });
  });

  describe("deleteChat", () => {
    it("DELETE /server/chats/:id - returns 204", async () => {
      ctx.prisma.chat.delete.mockResolvedValue(chat);

      const res = await ctx.app.inject({ method: "DELETE", url: "/server/chats/1" });

      expect(res.statusCode).toBe(204);
      expect(ctx.prisma.chat.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });
});
