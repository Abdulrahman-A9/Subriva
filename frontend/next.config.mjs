/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    // Lint warnings don't fail the build — run `next lint` separately
    ignoreDuringBuilds: true,
  },
  typescript: {
    // tsc is run separately via `next type-check`; don't double-check during build
    ignoreBuildErrors: true,
  },  // ── Production optimisations ───────────────────────────

  experimental: {
    // Split recharts + heavy charting libs into separate chunks
    optimizePackageImports: ['recharts', 'lucide-react', '@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
  },  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
    ],
  },
  // Env exposed to browser
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
    NEXT_PUBLIC_PLATFORM_NAME: process.env.NEXT_PUBLIC_PLATFORM_NAME || 'AtlasCore',
  },
};

export default nextConfig;
