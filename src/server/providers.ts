const PROVIDERS = ["github", "google"] as const;
export type Provider = (typeof PROVIDERS)[number];

type ProviderEnv = Record<`AUTH_${Uppercase<Provider>}_CLIENT_${"ID" | "SECRET"}`, string>;

const NAMES: { [P in Provider]: Uppercase<P> } = { github: "GITHUB", google: "GOOGLE" };

const credentials = (env: ProviderEnv, provider: Provider) => ({
  clientId: env[`AUTH_${NAMES[provider]}_CLIENT_ID`],
  clientSecret: env[`AUTH_${NAMES[provider]}_CLIENT_SECRET`],
});

export const enabledProviders = (env: ProviderEnv) =>
  PROVIDERS.filter((provider) => {
    const { clientId, clientSecret } = credentials(env, provider);
    return clientId && clientSecret;
  });

export const socialProviders = (env: ProviderEnv) =>
  Object.fromEntries(
    enabledProviders(env).map((provider) => [provider, credentials(env, provider)]),
  );
