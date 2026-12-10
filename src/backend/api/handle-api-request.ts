import { NextResponse } from "next/server";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number = 400,
    readonly code: string = "BAD_REQUEST",
  ) {
    super(message);
  }
}

function requestId(): string {
  return crypto.randomUUID();
}

export async function handleApiRequest<T>(
  operationName: string,
  operation: () => Promise<T>,
): Promise<NextResponse<T | { error: string }>> {
  const id = requestId();
  try {
    const response = NextResponse.json(await operation(), {
      headers: { "X-Request-ID": id },
    });
    return response;
  } catch (error) {
    console.error(`API operation failed: ${operationName}`, error);
    if (error instanceof ApiError) {
      return NextResponse.json(
        { error: error.message, code: error.code, requestId: id },
        { status: error.status, headers: { "X-Request-ID": id } },
      );
    }
    const postgresError = error as { code?: string; detail?: string; message?: string };
    if (postgresError.code === "P0001" || postgresError.code?.startsWith("23")) {
      const message = postgresError.message?.includes("stock insuficiente")
        ? "Stock insuficiente para el movimiento"
        : "Los datos incumplen una regla de base de datos";
      return NextResponse.json(
        { error: message, code: "BUSINESS_CONFLICT", requestId: id },
        { status: 409, headers: { "X-Request-ID": id } },
      );
    }
    return NextResponse.json(
      { error: "Internal server error", code: "INTERNAL_ERROR", requestId: id },
      { status: 500, headers: { "X-Request-ID": id } },
    );
  }
}
