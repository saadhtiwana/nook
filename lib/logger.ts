import pino from "pino";

export const logger = pino({
  base: { service: "nook-web" },
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: { level: (label) => ({ level: label }) },
});
