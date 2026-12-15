import { getServerSession, type NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { database, databaseConfigured } from "@/server/db";
import { User } from "@/server/models";
import { checkPassword, emailInput, hashPassword, limit, siteUrl, trustedIp } from "@/server/security";

declare module "next-auth" {
  interface Session {
    agent?: { id: string; version: number };
  }
}

const input = z.object({ email: emailInput, password: z.string().max(128) });

export const authOptions: NextAuthOptions = {
  secret: process.env.AUTH_SECRET,
  useSecureCookies: siteUrl().protocol === "https:",
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  providers: [Credentials({
    credentials: { email: {}, password: {} },
    async authorize(credentials, request) {
      const parsed = input.safeParse(credentials);
      if (!parsed.success || !databaseConfigured()) return null;
      const { email, password } = parsed.data;
      await limit("login-ip", trustedIp(new Headers(request.headers)) || "unknown", 50, 900);
      await limit("login-account", email, 12, 900);
      const user = await User.findOne({ email });
      if (!await checkPassword(password, user?.passwordHash) || !user || user.disabled) return null;
      if (!user.passwordHash.startsWith("argon2id-v1:")) {
        await User.updateOne({ _id: user._id, passwordHash: user.passwordHash }, { $set: { passwordHash: await hashPassword(password) } });
      }
      return { id: String(user._id), email: user.email, sessionVersion: user.sessionVersion };
    },
  })],
  callbacks: {
    jwt({ token, user }) {
      if (user && "sessionVersion" in user) token.version = user.sessionVersion;
      return token;
    },
    session({ session, token }) {
      if (token.sub && typeof token.version === "number") session.agent = { id: token.sub, version: token.version };
      return session;
    },
  },
};

export async function currentAgent() {
  if (!databaseConfigured() || !process.env.AUTH_SECRET) return null;
  const session = await getServerSession(authOptions);
  if (!session?.agent) return null;
  await database();
  return User.findOne({ _id: session.agent.id, sessionVersion: session.agent.version, disabled: false }).select("-passwordHash").lean();
}
