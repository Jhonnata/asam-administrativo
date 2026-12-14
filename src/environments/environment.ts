/** Produção (`ng build`). API Laravel v2 publicada. */
export const environment = {
  production: true,
  apiUrl: 'https://api.asam.org.br/api/v2/',
  federation: { remotes: {} as Record<string, string>, manifestUrl: null as string | null, timeoutMs: 15_000 },
};
