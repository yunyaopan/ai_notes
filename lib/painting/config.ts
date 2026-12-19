export const PAINTING_CONFIG = {
  maxDownloadBytes: 15 * 1024 * 1024,
  maxWorkingWidth: 1600,
  maxWorkingHeight: 1600,
  maxDecodedPixels: 12_000_000,
  requestTimeoutMs: 25_000,
  brightness: {
    mediumMin: 33,
    highMin: 67,
  },
  tonalRange: {
    mediumMin: 35,
    longMin: 65,
  },
} as const;
