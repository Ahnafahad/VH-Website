#!/usr/bin/env node
// Generates the Sign in with Apple client secret (an ES256 JWT, max 6 months validity).
// Put the printed value in APPLE_CLIENT_SECRET and re-run before it expires.
//
//   APPLE_TEAM_ID=... APPLE_KEY_ID=... APPLE_ID=<services id> \
//   APPLE_PRIVATE_KEY="$(cat AuthKey_XXXX.p8)" node scripts/generate-apple-client-secret.mjs
//
// Makes no network call. The private key stays on your machine.
import { SignJWT, importPKCS8 } from 'jose';

const { APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_ID, APPLE_PRIVATE_KEY } = process.env;
if (!APPLE_TEAM_ID || !APPLE_KEY_ID || !APPLE_ID || !APPLE_PRIVATE_KEY) {
  console.error('Set APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_ID and APPLE_PRIVATE_KEY.');
  process.exit(1);
}
const key = await importPKCS8(APPLE_PRIVATE_KEY.replace(/\\n/g, '\n'), 'ES256');
const now = Math.floor(Date.now() / 1000);
const jwt = await new SignJWT({})
  .setProtectedHeader({ alg: 'ES256', kid: APPLE_KEY_ID })
  .setIssuer(APPLE_TEAM_ID)
  .setIssuedAt(now)
  .setExpirationTime(now + 60 * 60 * 24 * 180)
  .setAudience('https://appleid.apple.com')
  .setSubject(APPLE_ID)
  .sign(key);
console.log(jwt);
