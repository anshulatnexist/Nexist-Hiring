import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { users, companies } from "@/db/schema";
import { eq } from "drizzle-orm";

interface AppTokenFields {
  id?: string;
  role?: string;
  companyId?: string;
  companyName?: string;
  avatarColor?: string;
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  trustHost: true,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!email || !password) return null;

        const user = await db.query.users.findFirst({
          where: eq(users.email, email.toLowerCase().trim()),
        });
        if (!user) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        const company = await db.query.companies.findFirst({
          where: eq(companies.id, user.companyId),
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          companyId: user.companyId,
          companyName: company?.name ?? "",
          avatarColor: user.avatarColor,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      const t = token as typeof token & AppTokenFields;
      if (user) {
        t.id = user.id;
        t.role = user.role;
        t.companyId = user.companyId;
        t.companyName = user.companyName;
        t.avatarColor = user.avatarColor;
      }
      return t;
    },
    async session({ session, token }) {
      const t = token as typeof token & AppTokenFields;
      if (session.user) {
        session.user.id = t.id ?? "";
        session.user.role = t.role ?? "";
        session.user.companyId = t.companyId ?? "";
        session.user.companyName = t.companyName ?? "";
        session.user.avatarColor = t.avatarColor ?? "";
      }
      return session;
    },
  },
});
