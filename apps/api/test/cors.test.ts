import { describe, it, expect } from "vitest";
import { call, get } from "./helpers";

const preflight = (origin: string) =>
  call("OPTIONS", "/auth/login", {
    headers: { Origin: origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" },
  });

describe("CORS", () => {
  it.each([
    "https://thegrowingdisciples.com",
    "https://grace-chapel.thegrowingdisciples.com",
    "http://localhost:3000",
  ])("allows %s", async (origin) => {
    const r = await preflight(origin);
    expect(r.status).toBe(204);
    expect(r.res.headers.get("Access-Control-Allow-Origin")).toBe(origin);
    expect(r.res.headers.get("Access-Control-Allow-Headers")).toMatch(/Authorization/);
    expect(r.res.headers.get("Access-Control-Allow-Headers")).toMatch(/X-Setup-Secret/);
  });

  it.each([
    "https://evil.example.com",
    "https://thegrowingdisciples.com.evil.example",
    "http://grace-chapel.thegrowingdisciples.com",   // must be https
    "https://Grace.thegrowingdisciples.com",          // uppercase is not a valid slug
    "https://kids-sunday-school.pages.dev",
  ])("denies %s", async (origin) => {
    const r = await preflight(origin);
    expect(r.res.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("echoes the allowed origin on real responses", async () => {
    const r = await get("/", { headers: { Origin: "https://thegrowingdisciples.com" } });
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ status: "ok" });
    expect(r.res.headers.get("Access-Control-Allow-Origin")).toBe("https://thegrowingdisciples.com");
    const denied = await get("/", { headers: { Origin: "https://evil.example.com" } });
    expect(denied.res.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
});
