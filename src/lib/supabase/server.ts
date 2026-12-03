import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();
  // Supabase oturum süresini Date.now() ile kontrol eder; bu okumanın istek anında yapılması gerekir.
  await io();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              if (value) cookieStore.set(name, value, options);
              else cookieStore.delete(name);
            });
          } catch {
            // Server Component içinden çağrıldığında yazılamaz; oturumu proxy yeniler.
          }
        },
      },
    },
  );
}
