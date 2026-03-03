/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    // 在 ESM 环境下使用 import.meta.url 计算当前目录
    root: new URL(".", import.meta.url).pathname,
  },
};

export default nextConfig;


