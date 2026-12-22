import { expect, it } from "vite-plus/test";
import { createAction } from "../action.ts";
import { failureKey } from "../errors.ts";

it.each([
  { failure: { code: "AUTH_CANCELLED" }, key: "passkey.cancelled" },
  { failure: { code: "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED" }, key: "passkey.exists" },
  { failure: { error: "wrong_code" }, key: "claim.wrong" },
  { failure: { error: "claim_expired" }, key: "claim.expired" },
  { failure: { code: 500 }, key: "error.generic" },
  { failure: { message: "offline" }, key: "error.generic" },
])("explains $failure as $key", ({ failure, key }) => {
  expect(failureKey(failure)).toBe(key);
});

it("tracks a running action", async () => {
  const action = createAction(async () => expect(action.pending()).toBe(true));
  await action.run();
  expect(action.pending()).toBe(false);
});

it("settles a failed action", async () => {
  const action = createAction(async () => {
    throw new Error("offline");
  });
  await expect(action.run()).rejects.toThrow("offline");
  expect(action.pending()).toBe(false);
});
