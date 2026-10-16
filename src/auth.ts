import NextAuth from 'next-auth';
import Discord from 'next-auth/providers/discord';

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  // Kratší platnost session (výchozích 30 dní je pro staff-schopné účty moc) —
  // ukradená cookie tak přestane platit do týdne.
  session: { maxAge: 7 * 24 * 3600, updateAge: 24 * 3600 },
  // Zapni AUTH_DEBUG=1 na Vercelu pro podrobné logy přihlašování (Runtime Logs).
  debug: process.env.AUTH_DEBUG === '1',
  providers: [
    Discord({
      clientId: process.env.AUTH_DISCORD_ID,
      clientSecret: process.env.AUTH_DISCORD_SECRET,
      issuer: 'https://discord.com',
      authorization: {
        url: 'https://discord.com/api/oauth2/authorize',
        params: { scope: 'identify guilds' },
      },
      token: 'https://discord.com/api/oauth2/token',
      userinfo: 'https://discord.com/api/users/@me',
    }),
  ],
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account?.access_token) {
        token.accessToken = account.access_token;
      }
      if (profile?.id) {
        token.discordId = profile.id as string;
      }
      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string | undefined;
      session.discordId = token.discordId as string | undefined;
      return session;
    },
  },
});
