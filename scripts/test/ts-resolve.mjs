// Test-only module resolve hook: lets Node's built-in TypeScript type stripping
// load the app's extensionless relative imports ("./config" → "./config.ts").
export async function resolve(specifier, context, next) {
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && !/\.[cm]?[jt]sx?$/.test(specifier)) {
    for (const ext of [".ts", ".tsx", "/index.ts"]) {
      try { return await next(specifier + ext, context); } catch { /* try next */ }
    }
  }
  return next(specifier, context);
}
