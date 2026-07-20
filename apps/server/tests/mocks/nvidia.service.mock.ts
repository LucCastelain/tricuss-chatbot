export const MOCK_AI_ANSWER = "Mocked AI answer.";

export const nvidiaServiceMock = {
  getCompletion: jest.fn(async () => MOCK_AI_ANSWER),
};

export function resetNvidiaMock(): void {
  nvidiaServiceMock.getCompletion.mockReset();
  nvidiaServiceMock.getCompletion.mockResolvedValue(MOCK_AI_ANSWER);
}
