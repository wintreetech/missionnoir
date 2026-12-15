import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  distDir: process.env.PLAYWRIGHT_TEST_BUILD === "true" ? ".next-e2e" : ".next",
  outputFileTracingIncludes: { "/*": ["./public/payment-marks/*.svg", "./public/payment-marks/*.png"] },
  typescript: { tsconfigPath: process.env.PLAYWRIGHT_TEST_BUILD === "true" ? "tsconfig.e2e.json" : "tsconfig.json" },
  async redirects() {
    return [
      { source: "/dashboard/missions/:path*", destination: "/hq/operations/:path*", permanent: true },
      { source: "/dashboard/wallet/:path*", destination: "/hq/points/:path*", permanent: true },
      { source: "/hq/wallet/:path*", destination: "/hq/points/:path*", permanent: true },
      { source: "/admin/wallets", destination: "/admin/points-accounts", permanent: true },
      { source: "/admin/credit-packages", destination: "/admin/points-pricing", permanent: true },
      { source: "/dashboard/:path*", destination: "/hq/:path*", permanent: true },
      { source: "/missions/:path*", destination: "/operations/:path*", permanent: true },
      { source: "/pricing", destination: "/points", permanent: true },
      { source: "/admin/missions/:path*", destination: "/admin/operations/:path*", permanent: true },
    ];
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
};

export default config;
