export const OWNER_ID = "H28WOLHjZncQc43RDsdqapZN1CuP5war";

export const VESPER = "https://noted-this.date/mcp";

export const VESPER_SCOPES = [
  "entries:create",
  "entries:read",
  "entries:update",
  "entries:delete",
  "photos:create",
  "photos:read",
  "tags:read",
  "tags:update",
] as const;

export type VesperScope = (typeof VESPER_SCOPES)[number];

// Owner resources are personal: only OWNER_ID gets tokens for them. Vesper is open to every user.
export const RESOURCES: Record<string, { access: "owner" | "anyone"; scopes: readonly string[] }> =
  {
    [VESPER]: { access: "anyone", scopes: VESPER_SCOPES },
    "https://blog.kawa.ee": { access: "owner", scopes: [] },
    "https://memos.kawa.ee": { access: "owner", scopes: [] },
    "https://status.kawa.ee": { access: "owner", scopes: [] },
  };

export const mayUse = (resource: string, userId: string) =>
  resource in RESOURCES && (RESOURCES[resource]!.access === "anyone" || userId === OWNER_ID);
