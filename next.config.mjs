/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Low-resource builders (Hostinger shared hosting / GitHub-import builder)
  // hit `spawn node EAGAIN` (process-limit) during `next build` with the
  // default worker pool. One build worker keeps the build inside the limit.
  experimental: {
    cpus: 1,
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
};

export default nextConfig;
