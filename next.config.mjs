export default {
  devIndicators: false,
  outputFileTracingIncludes: {
    // The server-rendered designer page and upload handler both read these files.
    "/*": ["./backend/fixtures/*.txt"],
    "/api/*": ["./node_modules/pdf-parse/dist/worker/**/*"],
  },
  serverExternalPackages: ["pdf-parse", "@napi-rs/canvas"],
};
