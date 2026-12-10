type Environment = {
  nodeEnv: "development" | "test" | "production";
  port: number;
  apiPrefix: string;
  jwt: {
    accessSecret: string;
    refreshSecret: string;
  };
  database: {
    host: string;
    port: number;
    name: string;
    user: string;
    password: string;
  };
};

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function integer(name: string, fallback: number): number {
  const value = process.env[name];
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`${name} must be an integer between 1 and 65535`);
  }
  return parsed;
}

export function getEnvironment(): Environment {
  const nodeEnv = process.env.NODE_ENV ?? "development";
  if (!["development", "test", "production"].includes(nodeEnv)) {
    throw new Error("NODE_ENV must be development, test, or production");
  }

  return {
    nodeEnv: nodeEnv as Environment["nodeEnv"],
    port: integer("PORT", 3000),
    apiPrefix: process.env.API_PREFIX?.trim() || "api/v1",
    jwt: {
      accessSecret: required("JWT_ACCESS_SECRET"),
      refreshSecret: required("JWT_REFRESH_SECRET"),
    },
    database: {
      host: process.env.POSTGRES_HOST?.trim() || "localhost",
      port: integer("POSTGRES_PORT", 5432),
      name: required("POSTGRES_DB"),
      user: required("POSTGRES_USER"),
      password: required("POSTGRES_PASSWORD"),
    },
  };
}
