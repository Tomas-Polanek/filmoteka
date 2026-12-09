/** @type {import('next').NextConfig} */
const nextConfig = {
  // /api-docs/openapi.yaml reads the spec from docs/ at runtime.
  outputFileTracingIncludes: {
    "/api-docs/openapi.yaml": ["./docs/openapi.yaml"],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "image.tmdb.org",
      },
    ],
  },
};

export default nextConfig;
