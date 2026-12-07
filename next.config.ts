import type {NextConfig} from 'next';
const nextConfig:NextConfig={poweredByHeader:false,...(process.env.NEXT_DIST_DIR?{distDir:process.env.NEXT_DIST_DIR}:{}),serverExternalPackages:['pg'],turbopack:{root:process.cwd()}};
export default nextConfig;
