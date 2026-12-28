// Vercel serverless entry: one function serves the API, the built storefront and SPA routes.
let appPromise;

module.exports = async (req, res) => {
  if (!appPromise) {
    appPromise = import('../server/src/app.js').then((mod) => mod.app);
  }
  const app = await appPromise;
  return app(req, res);
};
