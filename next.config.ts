import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true, // Deshabilitar optimización para desarrollo
  },
};

export default nextConfig;
