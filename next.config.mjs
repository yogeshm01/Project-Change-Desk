export default {
  devIndicators: false,
  outputFileTracingIncludes: {
    "/api/*": ["./fixtures/*.txt", "./node_modules/pdf-parse/dist/worker/**/*"],
  },
  serverExternalPackages: ["pdf-parse", "@napi-rs/canvas"],
};
