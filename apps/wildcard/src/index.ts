/**
 * Wildcard proxy — forwards all requests on *.thegrowingdisciples.com
 * to the Pages project. Preserves the original Host header via the
 * X-Forwarded-Host so the frontend can still detect the church slug
 * via window.location.hostname (which stays as the original subdomain).
 */

const PAGES_HOST = "kids-sunday-school.pages.dev";
const API_HOST   = "kss-api.holarwhaley2.workers.dev";

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const originalHost = url.hostname;
    const sub = originalHost.replace(/\.thegrowingdisciples\.com$/, "");

    if (sub === "www") return Response.redirect("https://thegrowingdisciples.com" + url.pathname + url.search, 301);

    // Route api subdomain to the API worker
    if (sub === "api") {
      url.hostname = API_HOST;
    } else {
      // Everything else → Pages frontend
      url.hostname = PAGES_HOST;
    }

    const proxied = new Request(url.toString(), {
      method: request.method,
      headers: request.headers,
      body: request.body,
      redirect: "manual",
    });
    // Pass the original host so anything server-side can see it
    proxied.headers.set("X-Forwarded-Host", originalHost);

    const res = await fetch(proxied);
    // Return the response as-is so headers/status flow through
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers: res.headers,
    });
  },
};
