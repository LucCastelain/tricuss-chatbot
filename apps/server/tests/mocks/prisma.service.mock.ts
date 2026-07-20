export function createPrismaMock() {
  return {
    chat: {
      findMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    message: {
      findMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    $queryRaw: jest.fn(),
    $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
  };
}

export type PrismaMock = ReturnType<typeof createPrismaMock>;
