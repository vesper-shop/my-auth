import { Show } from "solid-js";
import Account from "#src/components/Account.tsx";
import SignIn from "#src/components/SignIn.tsx";
import type { Props } from "./index.server.ts";

export default function IndexPage(props: Props) {
  return (
    <Show
      when={props.account}
      fallback={
        <SignIn
          providers={props.providers}
          client={props.client}
          linking={props.linking}
          next="/"
        />
      }
    >
      {(account) => <Account providers={props.providers} {...account()} />}
    </Show>
  );
}
