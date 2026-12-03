import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/oyuncu", "/firma", "/admin", "/sozlesme", "/panel"];

function expireCookie(response: NextResponse, name: string) {
  response.cookies.set(name, "", { path: "/", maxAge: 0 });
}

export async function proxy(request: NextRequest) {
  // Eski oturum parçaları birikince tarayıcı 431 alır. Sığmayan çerezleri silip aynı adrese dön.
  if ((request.headers.get("cookie") ?? "").length > 12000) {
    const response = NextResponse.redirect(request.nextUrl);
    for (const cookie of request.cookies.getAll()) {
      if (cookie.name.startsWith("sb-")) expireCookie(response, cookie.name);
    }
    return response;
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            if (value) response.cookies.set(name, value, options);
            else expireCookie(response, name);
          });
        },
      },
    },
  );

  // Ağ hatasında proxy'nin 500 HTML dönmesi, tarayıcıdaki sunucu aksiyonunu bozar.
  let user = null;
  try {
    ({
      data: { user },
    } = await supabase.auth.getUser());
  } catch {
    user = null;
  }

  const path = request.nextUrl.pathname;
  // Sunucu aksiyonu HTML giriş sayfasına yönlendirilirse istemci
  // "unexpected response" hatası verir; yetkiyi aksiyonun kendisi kontrol eder.
  const isServerAction = request.headers.has("next-action");
  if (!user && !isServerAction && PROTECTED.some((p) => path === p || path.startsWith(p + "/"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/giris";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
