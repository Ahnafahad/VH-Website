import type { NextConfig } from "next";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const withPWA = require("next-pwa");

const nextConfig: NextConfig = {
  // Type-check runs as its own `tsc --noEmit` step in `npm run build`; doing it
  // inside `next build` on top of webpack's heap OOM-killed the 8 GB Vercel builder.
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  // Last Word reads its content files at runtime; serverless bundles only ship files they are told about.
  outputFileTracingIncludes: {
    '/last-word': ['./content/last-word/sets/**'],
    '/admin/last-word': ['./content/last-word/sets/**'],
    '/api/last-word/progress': ['./content/last-word/sets/**'],
    '/api/last-word/content': ['./content/last-word/sets/**'],
    '/mocks/[slug]/solutions': ['./src/lib/mocks/solution-sheet/**'],
  },
  // Some links build the test URL from the DB bucket ('du_fbs'); the route slug is 'du-fbs'.
  async redirects() {
    return [{ source: '/tests/du_fbs/:path*', destination: '/tests/du-fbs/:path*', permanent: false }];
  },
  async headers() {
    return [
      {
        // Ensure Android package manager receives the correct MIME type for the APK.
        source: "/app/:file*.apk",
        headers: [
          { key: "Content-Type", value: "application/vnd.android.package-archive" },
          { key: "Content-Disposition", value: "attachment" },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options",  value: "nosniff" },
          { key: "X-Frame-Options",          value: "SAMEORIGIN" },
          { key: "X-XSS-Protection",         value: "1; mode=block" },
          { key: "Referrer-Policy",           value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy",        value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security",  value: "max-age=63072000; includeSubDomains; preload" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://va.vercel-scripts.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: blob: https://*.googleusercontent.com https://lh3.googleusercontent.com",
              "media-src 'self' https://*.r2.cloudflarestorage.com",
              "connect-src 'self' https://accounts.google.com https://*.r2.cloudflarestorage.com https://vitals.vercel-insights.com",
              "frame-src 'self' https://accounts.google.com",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

const pwaConfig = withPWA({
  dest: "public",
  disable: process.env.NODE_ENV === "development" || process.env.DISABLE_SW === "1",
  register: true,
  skipWaiting: true,
  // Drop caches left behind by older Workbox precache versions so users with
  // a stale pre-fix service worker don't keep serving broken responses.
  // (This is next-pwa's default, but we depend on it — keep it explicit.)
  cleanupOutdatedCaches: true,
  // Don't precache the large mock-test/accounting JSON blobs (several MB) —
  // they'd all download on first SW install, which made the app's first
  // launch crawl. They're fetched on demand by the pages that need them.
  publicExcludes: ["!data/**/*", "!migrate-students.html", "!tests/**/*", "!app/**/*"],
  // Never let the SW cache Next.js RSC payloads or API responses.
  // Stale RSC cache causes 2-minute blank screens on mobile navigation.
  //
  // networkTimeoutSeconds: without it, a stalled fetch (flaky mobile network,
  // backgrounded PWA) never resolves and App Router soft navigation hangs on
  // loading.tsx forever. With it, the strategy rejects after N seconds, the
  // fetch fails fast, and Next can surface an error / retry instead of hanging.
  //
  // Why NetworkFirst and not NetworkOnly: workbox-build's generateSW template
  // only allows networkTimeoutSeconds with NetworkFirst (it rejects it on
  // NetworkOnly at build time, even though the runtime strategy supports it).
  // So we use NetworkFirst with a cache that is NEVER populated:
  // cacheableResponse.statuses [0] means only opaque responses (cross-origin
  // no-cors) are cacheable — same-origin 200s are never stored. The cache
  // stays empty, so on timeout/failure there is no stale fallback and the
  // strategy rejects — identical behavior to NetworkOnly, plus the timeout.
  runtimeCaching: [
    // Offline study shell (flag LEXICORE_OFFLINE): serve the page from cache and refresh in the background so
    // /vocab/offline opens with no connection. Only the HTML document (never RSC payloads or API data).
    {
      urlPattern: ({ url, sameOrigin }: { url: URL; sameOrigin: boolean }) =>
        sameOrigin && url.pathname === "/vocab/offline" && !url.search.includes("_rsc="),
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "lexicore-offline-shell",
        cacheableResponse: { statuses: [200] },
        expiration: { maxEntries: 2, maxAgeSeconds: 30 * 24 * 60 * 60 },
      },
    },
    // RSC fetch requests (Next.js App Router internal fetches — ?_rsc=xxx)
    {
      urlPattern: /_rsc=/,
      handler: "NetworkFirst",
      options: {
        cacheName: "rsc-network-only",
        networkTimeoutSeconds: 10,
        cacheableResponse: { statuses: [0] },
      },
    },
    // Last Word's content bank is a static, versioned file: serve it from cache and refresh in the background,
    // so the game opens on a slow or dropped connection. Must come before the generic API rule below.
    {
      urlPattern: ({ url, sameOrigin }: { url: URL; sameOrigin: boolean }) =>
        sameOrigin && url.pathname === "/api/last-word/content",
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "last-word-content",
        cacheableResponse: { statuses: [200] },
        expiration: { maxEntries: 2, maxAgeSeconds: 7 * 24 * 60 * 60 },
      },
    },
    // API routes — always fresh. NB: workbox matches regexes against the FULL
    // request href (https://host/api/...), so a ^\/api\/ regex never matched —
    // use a same-origin pathname callback instead.
    {
      urlPattern: ({ url, sameOrigin }: { url: URL; sameOrigin: boolean }) =>
        sameOrigin && url.pathname.startsWith("/api/"),
      handler: "NetworkFirst",
      options: {
        cacheName: "api-network-only",
        networkTimeoutSeconds: 10,
        cacheableResponse: { statuses: [0] },
      },
    },
    // Page navigations (HTML documents) — always fresh
    {
      urlPattern: ({ request }: { request: Request }) =>
        request.mode === "navigate",
      handler: "NetworkFirst",
      options: {
        cacheName: "pages-network-only",
        networkTimeoutSeconds: 10,
        cacheableResponse: { statuses: [0] },
      },
    },
    // Next.js build artifacts — safe to cache forever
    {
      urlPattern: /^\/_next\/static\/.*/i,
      handler: "CacheFirst",
      options: {
        cacheName: "next-static",
        expiration: { maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 },
      },
    },
    // Static files (images, fonts, icons)
    {
      urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico|woff2?)$/i,
      handler: "CacheFirst",
      options: {
        cacheName: "static-assets",
        expiration: { maxEntries: 100, maxAgeSeconds: 30 * 24 * 60 * 60 },
      },
    },
  ],
});

export default pwaConfig(nextConfig);
