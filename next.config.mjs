export default {
  devIndicators: false,
  outputFileTracingIncludes: {
    // The server-rendered designer page and upload handler both read these files.
    "/*": ["./backend/fixtures/*.txt"],
  },
};
