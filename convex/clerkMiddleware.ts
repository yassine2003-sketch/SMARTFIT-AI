// import { defineAuthConfig } from "convex/server";
import { ConvexError } from "convex/values";
import { jwtVerify, importJWK } from "jose";

interface ClerkMiddlewareOptions {
    jwtTemplate: string;
    domain: string;
}

interface JwkKey {
    alg: string;
    [key: string]: any;
}

interface JwksResponse {
    keys: JwkKey[];
}

export default async function clerkMiddleware({
    jwtTemplate,
    domain,
}: ClerkMiddlewareOptions, token: string | null) {
    if (!token) return null;

    // Récupérer la clé publique JWKS de Clerk
    const jwks: JwksResponse = await fetch(`https://${domain}/.well-known/jwks.json`).then((res) =>
        res.json()
    );

    const key: JwkKey | undefined = jwks.keys[0];
    if (!key) throw new ConvexError("No JWKS key found");

    // Convertir la clé JWKS en clé utilisable
    const publicKey = await importJWK(key, key.alg);

    // Vérifier le token JWT
    const verified = await jwtVerify(token, publicKey, {
        issuer: `https://${domain}`,
        audience: jwtTemplate,
    });

    // Retourner l'identifiant utilisateur (sub = subject)
    return verified.payload.sub as string;
}
