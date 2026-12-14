import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, verifyToken } from "@/lib/auth";

const PRIVATE_PAGES = ["/dashboard", "/for-you"];
const AUTH_PAGES = ["/login", "/signup"];

export async function proxy(request: NextRequest) {
    const { pathname, search } = request.nextUrl;
    const token = request.cookies.get(AUTH_COOKIE)?.value;
    const userId = token ? await verifyToken(token) : null;
    
    const isPrivatePage = PRIVATE_PAGES.some((page) => pathname.startsWith(page));
    const isAuthPage = AUTH_PAGES.includes(pathname);

    if (isPrivatePage && !userId) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("next", pathname + search);
            return NextResponse.redirect(loginUrl);
    }

    if (isAuthPage && userId) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/dashboard/:path*", "/for-you", "/login", "/signup"],
};