import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: {
    position: "bottom-right",
  },
  images: {
    unoptimized: true, // Deshabilitar optimización para desarrollo
  },
};

export default nextConfig;
