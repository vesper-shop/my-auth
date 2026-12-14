import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const DEV_SECRET = "void-dev-better-auth-secret-1234567890";
const DIR = join(import.meta.dirname, "../.void/v3/d1/miniflare-D1DatabaseObject");

function localDatabase() {
  const [db, ...rest] = readdirSync(DIR)
    .filter((name) => name.endsWith(".sqlite") && name !== "metadata.sqlite")
    .map((name) => new DatabaseSync(join(DIR, name), { timeout: 5000 }))
    .filter((db) => {
      const found = db.prepare("select name from sqlite_master where name = 'session'").get();
      if (!found) db.close();
      return found;
    });
  rest.forEach((other) => other.close());
  if (!db) throw new Error("No local database; start pnpm dev first.");
  return db;
}

const encoded = (values: string[]) => JSON.stringify(JSON.stringify(values));

export function signIn(name: string) {
  const db = localDatabase();
  const now = Date.now();
  const userId = randomUUID();
  const token = randomBytes(24).toString("base64url");
  db.prepare(
    "insert into user (id, name, email, emailVerified, createdAt, updatedAt) values (?, ?, ?, 1, ?, ?)",
  ).run(userId, name, `${userId}@example.test`, now, now);
  db.prepare(
    "insert into session (id, expiresAt, token, createdAt, updatedAt, userAgent, userId) values (?, ?, ?, ?, ?, ?, ?)",
  ).run(randomUUID(), now + 86_400_000, token, now, now, "local", userId);
  db.close();
  const signature = createHmac("sha256", DEV_SECRET).update(token).digest("base64");
  return {
    userId,
    state: {
      cookies: [
        {
          name: "auth.session_token",
          value: encodeURIComponent(`${token}.${signature}`),
          domain: "localhost",
          path: "/",
          expires: Math.floor(now / 1000) + 86_400,
          httpOnly: true,
          secure: false,
          sameSite: "Lax" as const,
        },
      ],
      origins: [],
    },
  };
}

export function addClient(name: string, redirectUri: string, skipConsent: boolean) {
  const db = localDatabase();
  const clientId = randomUUID();
  const now = Date.now();
  db.prepare(
    `insert into oauthClient (id, clientId, name, redirectUris, scopes, grantTypes, responseTypes,
      tokenEndpointAuthMethod, skipConsent, createdAt, updatedAt) values (?, ?, ?, ?, ?, ?, ?, 'none', ?, ?, ?)`,
  ).run(
    randomUUID(),
    clientId,
    name,
    encoded([redirectUri]),
    encoded(["openid", "profile", "email", "offline_access"]),
    encoded(["authorization_code", "refresh_token"]),
    encoded(["code"]),
    skipConsent ? 1 : 0,
    now,
    now,
  );
  db.close();
  return clientId;
}

export function deleteUser(userId: string) {
  const db = localDatabase();
  db.prepare("delete from apikey where referenceId = ?").run(userId);
  db.prepare("delete from user where id = ?").run(userId);
  db.close();
}
