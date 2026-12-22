import { useShared } from "@void/solid";
import { createSignal, Show } from "solid-js";
import { toast } from "somoto";
import { createAction } from "#src/client/action.ts";
import { auth } from "#src/client/auth.ts";
import { failureKey } from "#src/client/errors.ts";
import Page from "#src/components/Page.tsx";
import Scopes from "#src/components/Scopes.tsx";
import SignIn from "#src/components/SignIn.tsx";
import { Button } from "#src/components/ui/button.tsx";
import { Field } from "#src/components/ui/field.tsx";
import { Spinner } from "#src/components/ui/spinner.tsx";
import { translator } from "#src/i18n.ts";
import type { Shared } from "#src/types.ts";
import type { Props } from "./claim.server.ts";

export default function ClaimPage(props: Props) {
  const shared = useShared<Shared>();
  const t = translator(shared.locale);
  const [code, setCode] = createSignal("");
  const [done, setDone] = createSignal(false);

  return (
    <Show
      when={shared.user}
      fallback={
        <SignIn
          providers={props.providers}
          client="Vesper"
          linking={null}
          next={`/claim?claim_attempt_token=${props.attempt}`}
        />
      }
    >
      {(user) => {
        const connect = createAction(async () => {
          const { error: failure } = await auth.$fetch("/agent/identity/confirm", {
            method: "POST",
            body: { attempt: props.attempt, code: code() },
          });
          if (!failure) return setDone(true);
          toast.error(
            failure.status === 403
              ? t("claim.otherAccount", { email: user().email })
              : t(failureKey(failure)),
          );
        });
        return (
          <Show
            when={!done()}
            fallback={<Page title={t("claim.done")} lede={null} children={null} />}
          >
            <Page title={t("claim.title")} lede={t("claim.lede")}>
              <Scopes scopes={props.scopes} />
              <form
                class="grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void connect.run();
                }}
              >
                <Field
                  label={t("claim.code")}
                  class="text-center font-mono tracking-[0.5em]"
                  value={code()}
                  onInput={(event) => setCode(event.currentTarget.value)}
                  inputMode="numeric"
                  autocomplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                />
                <Button variant="primary" type="submit" disabled={connect.pending()}>
                  {connect.pending() && <Spinner />}
                  {t("claim.connect")}
                </Button>
              </form>
            </Page>
          </Show>
        );
      }}
    </Show>
  );
}
