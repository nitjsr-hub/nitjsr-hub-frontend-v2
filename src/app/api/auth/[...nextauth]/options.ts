// src/app/api/auth/[...nextauth]/options.ts
import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { SupabaseAdapter } from '@auth/supabase-adapter';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY! // service role key, not public
);

export const authOptions: NextAuthOptions = {
  adapter: SupabaseAdapter({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    secret: process.env.SUPABASE_SERVICE_ROLE_KEY!,
  }),
  providers: [
    CredentialsProvider({
      id: 'credentials',
      name: 'Credentials',
      credentials: {
        identifier: { label: 'Email/Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.identifier || !credentials.password) {
          throw new Error('Missing email/username or password');
        }

        const { data: user, error } = await supabase
          .from('users')
          .select('*')
          .or(`email.eq.${credentials.identifier},username.eq.${credentials.identifier}`)
          .eq('is_verified', true)
          .limit(1)
          .single();

        if (error || !user) {
          throw new Error('No user found with this identifier');
        }

        const isPasswordCorrect = await bcrypt.compare(
          credentials.password,
          user.hashed_password
        );
        if (!isPasswordCorrect) {
          throw new Error('Incorrect password');
        }

        return {
          id: user.id,
          email: user.email,
          username: user.username,
          isVerified: user.is_verified,
          isAcceptingAnonymousMessages: user.is_accepting_anonymous_messages,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.isVerified = user.isVerified;
        token.email = user.email;
        token.isAcceptingAnonymousMessages = user.isAcceptingAnonymousMessages;
        token.username = user.username;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.isVerified = token.isVerified as boolean;
        session.user.email = token.email as string;
        session.user.isAcceptingAnonymousMessages = token.isAcceptingAnonymousMessages as boolean;
        session.user.username = token.username as string;
      }
      return session;
    },
  },
  session: {
    strategy: 'jwt',
  },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: '/sign-in',
  },
};
