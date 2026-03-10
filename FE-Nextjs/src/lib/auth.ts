import NextAuth from "next-auth";
import AzureADProvider from "next-auth/providers/azure-ad";
import GoogleProvider from "next-auth/providers/google";
import GitHubProvider from "next-auth/providers/github";
import CredentialsProvider from "next-auth/providers/credentials";

// Build providers array conditionally based on available environment variables
const providers = [];

// Add OAuth providers only if credentials are available
if (process.env.AZURE_AD_CLIENT_ID && process.env.AZURE_AD_CLIENT_SECRET) {
  providers.push(
    AzureADProvider({
      clientId: process.env.AZURE_AD_CLIENT_ID,
      clientSecret: process.env.AZURE_AD_CLIENT_SECRET,
      tenantId: process.env.AZURE_AD_TENANT_ID,
      authorization: {
        params: {
          redirect_uri: `${process.env.NEXTAUTH_URL}${process.env.AZURE_AD_CALLBACK_URL}`,
        },
      },
    })
  );
}

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    })
  );
}

if (process.env.GITHUB_ID && process.env.GITHUB_SECRET) {
  providers.push(
    GitHubProvider({
      clientId: process.env.GITHUB_ID,
      clientSecret: process.env.GITHUB_SECRET,
    })
  );
}

// Always add credentials provider - validates against backend API
providers.push(
  CredentialsProvider({
    name: "credentials",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      if (!credentials?.email || !credentials?.password) {
        return null;
      }

      try {
        // Call the actual backend API to validate credentials
        const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
        const response = await fetch(`${apiBaseUrl}/auth/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: credentials.email,
            password: credentials.password,
          }),
        });

        if (!response.ok) {
          console.error("Login failed with status:", response.status);
          return null;
        }

        const data = await response.json();

        if (data.access_token) {
          // Return user object with token for session
          return {
            id: data.user?.id || credentials.email,
            name: data.user?.name || credentials.email.split("@")[0],
            email: data.user?.email || credentials.email,
            image: data.user?.avatar || null,
            accessToken: data.access_token,
          };
        }

        return null;
      } catch (error) {
        console.error("Login error:", error);
        return null;
      }
    },
  })
);

const authConfig = {
  providers: providers,
  pages: {
    signIn: "/login",
    signUp: "/register",
  },
  callbacks: {
    async redirect({ url, baseUrl }: { url: string; baseUrl: string }): Promise<string> {
      // Use NEXTAUTH_URL if available, otherwise use baseUrl
      const redirectBase = process.env.NEXTAUTH_URL || baseUrl;

      // Allows relative callback URLs
      if (url.startsWith("/")) return `${redirectBase}${url}`;
      // Allows callback URLs on the same origin
      else if (new URL(url).origin === new URL(redirectBase).origin) return url;
      return redirectBase;
    },
  },
  debug: process.env.NODE_ENV === "development",
  trustHost: true,
};

const nextAuth = NextAuth(authConfig);

// NextAuth v4 exports
export default nextAuth;
export const { handlers, auth, signIn, signOut } = nextAuth;
export { authConfig };
export const authOptions = authConfig; // For getServerSession compatibility
