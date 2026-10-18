// Hodnoty vložené přes PowerShell/kopírování mohou obsahovat BOM, zero-width
// znaky, mezery nebo uvozovky — fetch na Upstash pak selže a middleware zamkne
// celý web. Proto je čistíme stejně jako URL v next.config.mjs.
export function upstashEnv(): { url: string; token: string } {
  const clean = (v: string | undefined) =>
    (v ?? '').replace(/[\uFEFF\u200B-\u200D\u2060]/g, '').trim().replace(/^(['"])(.*)\1$/, '$2').trim();
  return {
    url: clean(process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL).replace(/\/+$/, ''),
    token: clean(process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN),
  };
}
