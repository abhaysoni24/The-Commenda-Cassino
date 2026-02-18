import { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { createUser, getUserByEmail } from './db';
import { randomUUID } from 'crypto';

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      const email = user.email ?? '';
      if (!email || !email.endsWith('@commenda.io')) {
        return false; // Restricted to @commenda.io only
      }
      // Create user in DB if they don't exist
      createUser({
        id: randomUUID(),
        email,
        name: user.name ?? email,
        image: user.image ?? null,
      });
      return true;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub!;
        const dbUser = getUserByEmail(session.user.email!);
        session.user.tokenBalance = dbUser?.token_balance ?? 1000;
        session.user.isAdmin = session.user.email === process.env.ADMIN_EMAIL;
      }
      return session;
    },
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
      }
      return token;
    },
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  session: {
    strategy: 'jwt',
  },
};

// Extend NextAuth types
declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      tokenBalance: number;
      isAdmin: boolean;
    };
  }
}
