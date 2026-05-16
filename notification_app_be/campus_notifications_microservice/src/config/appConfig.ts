import "dotenv/config";

const getEnv = (key: string, defaultValue?: string): string => {
  const value = process.env[key] ?? defaultValue;
  if (value === undefined) {
    throw new Error(`Environment variable ${key} is required but not set.`);
  }
  return value;
};

export const appConfig = {
  port: Number(getEnv("PORT", "3000")),
  affordmedBaseUrl: getEnv(
    "AFFORDMED_BASE_URL",
    "http://4.224.186.213/evaluation-service"
  ),
  affordmedAccessToken: process.env.AFFORDMED_ACCESS_TOKEN,
  affordmedClientId: process.env.AFFORDMED_CLIENT_ID,
  affordmedClientSecret: process.env.AFFORDMED_CLIENT_SECRET,
  affordmedEmail: process.env.AFFORDMED_EMAIL,
  affordmedOwnerName: process.env.AFFORDMED_OWNER_NAME,
  affordmedRollNo: process.env.AFFORDMED_ROLL_NO,
  affordmedAccessCode: process.env.AFFORDMED_ACCESS_CODE,
  requestTimeoutMs: Number(getEnv("REQUEST_TIMEOUT_MS", "8000")),
  nodeEnv: getEnv("NODE_ENV", "development")
} as const;

