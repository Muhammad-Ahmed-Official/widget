/** Is a page at `origin` allowed to use a widget served from `host`? */
export function isAllowedOrigin(origin: string, host: string | null, domains: string[], allowLocalhost: boolean) {
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  if (url.host === host) return true;
  if (allowLocalhost && ["localhost", "127.0.0.1"].includes(url.hostname)) return true;
  return domains.some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`));
}
