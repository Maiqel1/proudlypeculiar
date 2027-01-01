import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: [require.resolve("./loaders/old-safari-css.cjs"), "@tailwindcss/turbopack"],
        as: "*.css",
      },
      "**/node_modules/@react-pdf/textkit/lib/textkit.js": {
        loaders: [require.resolve("./loaders/textkit-no-lookbehind.cjs")],
      },
    },
  },
};

export default nextConfig;
