import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';

export default async function Home() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;

  let isAuthenticated = false;
  if (token) {
    const parts = token.split('.');
    if (parts.length === 3) {
      try {
        const payloadJson = Buffer.from(
          parts[1].replace(/-/g, '+').replace(/_/g, '/'),
          'base64'
        ).toString('utf8');
        const payload = JSON.parse(payloadJson) as { exp?: number };
        if (!payload.exp) {
          isAuthenticated = true;
        } else {
          const nowSeconds = Math.floor(Date.now() / 1000);
          isAuthenticated = payload.exp > nowSeconds;
        }
      } catch {
        isAuthenticated = false;
      }
    }
  }

  if (isAuthenticated) {
    redirect('/chat');
  } else {
    redirect('/login');
  }
}
