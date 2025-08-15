// convex/auth.config.ts
export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN, // mighty-marten-37.clerk.accounts.dev
      applicationID: "convex",                      // doit matcher le nom du template JWT
    },
  ],
};
