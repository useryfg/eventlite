import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 生产环境关闭 x-powered-by，减少指纹暴露
  poweredByHeader: false,
};

export default nextConfig;
