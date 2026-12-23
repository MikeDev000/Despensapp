import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins/username";
import { prisma } from "@/infrastructure/db/prisma";

const DEV_FALLBACK_SECRET =
  "mi-despensa-dev-fallback-secret-only-local-32chars";

export function isGoogleAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim(),
  );
}

export const auth = betterAuth({
  secret:
    process.env.BETTER_AUTH_SECRET ||
    (process.env.NODE_ENV !== "production" ? DEV_FALLBACK_SECRET : undefined),
  baseURL: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  advanced: {
    database: {
      generateId: "uuid",
    },
  },
  user: {
    modelName: "Usuario",
    fields: {
      name: "nombre",
    },
    additionalFields: {
      nombreCasa: {
        type: "string",
        required: false,
        input: true,
      },
    },
  },
  session: {
    modelName: "Session",
    // 90 días de sesión persistente ("Recordar sesión") para acceso directo vía NFC
    expiresIn: 60 * 60 * 24 * 90,
    // Solo refresca la fila en Neon una vez cada 7 días para cuidar cuotas gratuitas
    updateAge: 60 * 60 * 24 * 7,
    // Valida la sesión criptográficamente en cookie durante 30 min sin tocar Neon
    cookieCache: {
      enabled: true,
      maxAge: 60 * 30,
    },
  },
  account: {
    modelName: "Account",
  },
  verification: {
    modelName: "Verification",
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
  },
  socialProviders: isGoogleAuthConfigured()
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID as string,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
          mapProfileToUser: () => ({
            image: undefined,
          }),
        },
      }
    : undefined,
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: {
            ...user,
            image: null,
          },
        }),
      },
    },
  },
  plugins: [
    username({
      displayUsername: false,
      minUsernameLength: 3,
      maxUsernameLength: 30,
    }),
    nextCookies(),
  ],
});
