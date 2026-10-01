#!/usr/bin/env node
/**
 * Reset a super admin's password in D1.
 *
 *   cd apps/api
 *   node scripts/reset-superadmin-password.mjs [email] [--local]
 *
 * Prompts for the new password (input hidden), hashes it with the same
 * PBKDF2 scheme as src/lib/password.ts, and updates super_admins via wrangler.
 * Defaults to the remote (production) database; pass --local for wrangler dev.
 */
import { execFileSync } from "node:child_process";
import { webcrypto as crypto } from "node:crypto";
import readline from "node:readline";

const args = process.argv.slice(2);
const local = args.includes("--local");
const emailArg = args.find((a) => !a.startsWith("--"));

const PBKDF2_ITERATIONS = 100_000; // must match src/lib/password.ts
const hex = (b) => Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join("");

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" }, key, 256);
  return `pbkdf2:${hex(salt)}:${hex(new Uint8Array(bits))}`;
}

function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (s) => { if (s.includes(question)) rl.output.write(s); };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function main() {
  const email = (emailArg ?? (await ask("Super admin email: "))).trim().toLowerCase();
  if (!/^[^@\s']+@[^@\s']+$/.test(email)) throw new Error("That doesn't look like an email address.");

  const password = await ask("New password (min 8 characters): ", true);
  if (password.length < 8) throw new Error("Password must be at least 8 characters.");
  const confirm = await ask("Repeat new password: ", true);
  if (password !== confirm) throw new Error("Passwords don't match.");

  const hash = await hashPassword(password);
  const sql = `UPDATE super_admins SET password_hash = '${hash}' WHERE email = '${email}'`;
  const out = execFileSync(
    "npx",
    ["wrangler", "d1", "execute", "kss-db", local ? "--local" : "--remote", "--json", "--command", sql],
    { encoding: "utf8", stdio: ["inherit", "pipe", "inherit"] },
  );
  const changes = JSON.parse(out)?.[0]?.meta?.changes ?? 0;
  if (changes !== 1) {
    console.error(`No super admin found with email ${email}. Nothing changed.`);
    process.exit(1);
  }
  console.log(`Password updated for ${email}. Sign in at https://thegrowingdisciples.com/superadmin`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
}
