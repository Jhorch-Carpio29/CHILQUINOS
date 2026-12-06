// Worker del frontend: sirve los estáticos y reenvía /v1/* al API (mismo origen → cookies de primera parte).
interface Fetcher {
  fetch(request: Request): Promise<Response>;
}
interface Env {
  ASSETS: Fetcher;
  API: Fetcher;
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/v1/")) return env.API.fetch(request);
    return env.ASSETS.fetch(request);
  },
};
