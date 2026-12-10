import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { getEnvironment } from "@/backend/config/environment";
import { ApiError } from "@/backend/api/handle-api-request";
import { withTransaction } from "@/backend/repositories/postgres";

type AuthUser = {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  active: boolean;
};

function secret(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

function hashToken(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

async function signAccessToken(user: AuthUser): Promise<string> {
  const environment = getEnvironment();
  return new SignJWT({ sub: String(user.id), email: user.email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret(environment.jwt.accessSecret));
}

async function signRefreshToken(user: AuthUser): Promise<string> {
  const environment = getEnvironment();
  return new SignJWT({ sub: String(user.id), type: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret(environment.jwt.refreshSecret));
}

export async function login(email: string, password: string, ipAddress?: string, userAgent?: string) {
  const normalizedEmail = email.trim().toLowerCase();
  let user: AuthUser | undefined;

  await withTransaction(async (client) => {
    const result = await client.query<AuthUser>(
      `SELECT id, name, email, password_hash AS "passwordHash", active
       FROM users WHERE lower(email) = $1`,
      [normalizedEmail],
    );
    user = result.rows[0];
  });

  if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError("Credenciales inválidas", 401, "INVALID_CREDENTIALS");
  }

  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken(user),
    signRefreshToken(user),
  ]);
  const refreshValue = `${randomBytes(32).toString("hex")}.${refreshToken}`;

  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, ip_address, user_agent)
       VALUES ($1, $2, CURRENT_TIMESTAMP + INTERVAL '7 days', $3, $4)`,
      [user!.id, hashToken(refreshValue), ipAddress ?? null, userAgent ?? null],
    );
    await client.query(
      "UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1",
      [user!.id],
    );
    await client.query(
      `INSERT INTO audit_events (user_id, action, entity_type, entity_id, summary, ip_address, user_agent)
       VALUES ($1, 'login', 'auth', $4::text, 'Inicio de sesión exitoso', $2, $3)`,
      [user!.id, ipAddress ?? null, userAgent ?? null, String(user!.id)],
    );
  });

  return { accessToken, refreshToken: refreshValue, expiresIn: 900, user: { id: user.id, name: user.name, email: user.email } };
}

export async function verifyAccessToken(accessToken: string): Promise<{ id: number; email: string }> {
  const environment = getEnvironment();
  try {
    const verified = await jwtVerify(accessToken, secret(environment.jwt.accessSecret));
    return { id: Number(verified.payload.sub), email: String(verified.payload.email ?? "") };
  } catch {
    throw new ApiError("Sesión inválida", 401, "UNAUTHORIZED");
  }
}

export async function refreshSession(refreshToken: string, ipAddress?: string, userAgent?: string) {
  const environment = getEnvironment();
  const separatorIndex = refreshToken.indexOf(".");
  const jwt = separatorIndex >= 0 ? refreshToken.slice(separatorIndex + 1) : "";
  if (!jwt) throw new ApiError("Refresh token inválido", 401, "UNAUTHORIZED");

  try {
    await jwtVerify(jwt, secret(environment.jwt.refreshSecret));
  } catch {
    throw new ApiError("Refresh token inválido", 401, "UNAUTHORIZED");
  }

  return withTransaction(async (client) => {
    const existing = await client.query(
      `SELECT rt.id, rt.user_id, u.name, u.email
       FROM refresh_tokens rt
       INNER JOIN users u ON u.id = rt.user_id
       WHERE rt.token_hash = $1 AND rt.revoked_at IS NULL
         AND rt.expires_at > CURRENT_TIMESTAMP AND u.active = TRUE`,
      [hashToken(refreshToken)],
    );
    if (existing.rowCount !== 1) throw new ApiError("Refresh token inválido", 401, "UNAUTHORIZED");

    const row = existing.rows[0] as { id: number; user_id: number; name: string; email: string };
    const user: AuthUser = { id: row.user_id, name: row.name, email: row.email, passwordHash: "", active: true };
    const [accessToken, newJwt] = await Promise.all([signAccessToken(user), signRefreshToken(user)]);
    const newRefresh = `${randomBytes(32).toString("hex")}.${newJwt}`;

    await client.query(
      "UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP, replaced_by_hash = $1 WHERE id = $2",
      [hashToken(newRefresh), row.id],
    );
    await client.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, ip_address, user_agent)
       VALUES ($1, $2, CURRENT_TIMESTAMP + INTERVAL '7 days', $3, $4)`,
      [row.user_id, hashToken(newRefresh), ipAddress ?? null, userAgent ?? null],
    );
    await client.query(
      `INSERT INTO audit_events (user_id, action, entity_type, entity_id, summary)
       VALUES ($1, 'refresh', 'auth', $2::text, 'Sesión renovada')`,
      [row.user_id, String(row.user_id)],
    );
    return { accessToken, refreshToken: newRefresh, expiresIn: 900, user: { id: row.user_id, name: row.name, email: row.email } };
  });
}

export async function revokeSession(refreshToken: string) {
  await withTransaction(async (client) => {
    await client.query(
      "UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE token_hash = $1 AND revoked_at IS NULL",
      [hashToken(refreshToken)],
    );
  });
  return { loggedOut: true };
}

export async function requireUser(request: Request) {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) throw new ApiError("Sesión requerida", 401, "UNAUTHORIZED");
  return verifyAccessToken(header.slice(7));
}

export async function requirePermission(request: Request, permissionCode: string) {
  const user = await requireUser(request);
  await withTransaction(async (client) => {
    const result = await client.query(
      `SELECT 1
       FROM user_roles ur
       INNER JOIN role_permissions rp ON rp.role_id = ur.role_id
       INNER JOIN permissions p ON p.id = rp.permission_id
       WHERE ur.user_id = $1 AND p.code = $2
       LIMIT 1`,
      [user.id, permissionCode],
    );
    if (result.rowCount !== 1) throw new ApiError("Permiso insuficiente", 403, "FORBIDDEN");
  });
  return user;
}

export async function changePassword(accessToken: string, currentPassword: string, newPassword: string) {
  if (newPassword.length < 12) {
    throw new ApiError("La nueva contraseña debe tener al menos 12 caracteres", 400, "VALIDATION_ERROR");
  }
  const user = await verifyAccessToken(accessToken);
  await withTransaction(async (client) => {
    const result = await client.query<{ password_hash: string }>(
      "SELECT password_hash FROM users WHERE id = $1 AND active = TRUE",
      [user.id],
    );
    if (result.rowCount !== 1 || !(await bcrypt.compare(currentPassword, result.rows[0].password_hash))) {
      throw new ApiError("Contraseña actual inválida", 401, "INVALID_CREDENTIALS");
    }
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await client.query("UPDATE users SET password_hash = $1 WHERE id = $2", [passwordHash, user.id]);
    await client.query("UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND revoked_at IS NULL", [user.id]);
    await client.query(
      `INSERT INTO audit_events (user_id, action, entity_type, entity_id, summary)
       VALUES ($1, 'change_password', 'auth', $2::text, 'Contraseña modificada')`,
      [user.id, String(user.id)],
    );
  });
  return { changed: true };
}
