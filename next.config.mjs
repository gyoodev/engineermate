/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep static generation within the memory budget of small build runners.
  experimental: { cpus: 2 },
  poweredByHeader: false,
  async headers() {
    return [{source:'/:path*',headers:[
      {key:'X-Content-Type-Options',value:'nosniff'},
      {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
      {key:'Content-Security-Policy',value:"frame-ancestors 'none'; base-uri 'self'; object-src 'none'"},
      {key:'Permissions-Policy',value:'camera=(self), geolocation=(), microphone=()'},
    ]},{source:'/library/reference/:file',headers:[
      {key:'Content-Disposition',value:'attachment'},
      {key:'Content-Security-Policy',value:"sandbox; default-src 'none'; frame-ancestors 'none'"},
    ]}];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
