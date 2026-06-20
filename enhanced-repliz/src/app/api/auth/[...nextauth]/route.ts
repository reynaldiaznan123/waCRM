import NextAuth from "next-auth";
import FacebookProvider from "next-auth/providers/facebook";
import InstagramProvider from "next-auth/providers/instagram";

export const authOptions = {
  providers: [
    FacebookProvider({
      clientId: process.env.FACEBOOK_CLIENT_ID || "MOCK_FB_ID",
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET || "MOCK_FB_SECRET",
    }),
    InstagramProvider({
      clientId: process.env.INSTAGRAM_CLIENT_ID || "MOCK_IG_ID",
      clientSecret: process.env.INSTAGRAM_CLIENT_SECRET || "MOCK_IG_SECRET",
    }),
    {
      id: "tiktok",
      name: "TikTok",
      type: "oauth" as const,
      authorization: "https://www.tiktok.com/v2/auth/authorize/?scope=user.info.basic",
      token: "https://open.tiktokapis.com/v2/oauth/token/",
      userinfo: "https://open.tiktokapis.com/v2/user/info/",
      clientId: process.env.TIKTOK_CLIENT_KEY || "MOCK_TIKTOK_KEY",
      clientSecret: process.env.TIKTOK_CLIENT_SECRET || "MOCK_TIKTOK_SECRET",
      profile(profile: any) {
        return {
          id: profile.data?.user?.open_id || "mock_id",
          name: profile.data?.user?.display_name || "Mock User",
          image: profile.data?.user?.avatar_url || "",
        };
      },
    }
  ],
  callbacks: {
    async jwt({ token, account }: any) {
      if (account) {
        token.accessToken = account.access_token;
      }
      return token;
    },
    async session({ session, token }: any) {
      (session as any).accessToken = token.accessToken;
      return session;
    },
  },
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
