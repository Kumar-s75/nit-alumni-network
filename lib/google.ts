export function googleConfig(env: Record<string, string | undefined>) {
  const clientId = env.GOOGLE_CLIENT_ID?.trim(),
    clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret || !env.BETTER_AUTH_URL?.trim())
    return undefined;
  return { clientId, clientSecret, prompt: "select_account" as const };
}
