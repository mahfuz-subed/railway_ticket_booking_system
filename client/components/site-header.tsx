"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { logout } from "@/api/auth";
import { useSession } from "@/lib/auth-client";

function RailMark() {
  return (
    <svg
      viewBox="0 0 32 32"
      className="h-7 w-7 shrink-0 text-rail-green"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M7 4v24M25 4v24" />
      <path d="M10 9h12M10 16h12M10 23h12" strokeWidth="1.5" />
      <path d="M16 6l4 4-4 4-4-4 4-4Z" className="fill-rail-green stroke-none" />
    </svg>
  );
}

function MenuIcon({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {isOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const displayName = session?.user?.name?.trim();
  const userName = displayName || "Passenger";
  const isAuthenticated = Boolean(session?.user);

  const links = isAuthenticated
    ? [
        { href: "/", label: "Search" },
        { href: "/dashboard", label: "Dashboard" },
        { href: "/bookings", label: "My Bookings" },
      ]
    : [
        { href: "/", label: "Search" },
        { href: "/login", label: "Log in" },
      ];

  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isMenuOpen]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const onLogout = async () => {
    await logout();
    router.push("/");
    router.refresh();
  };

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-rail-surface focus:px-4 focus:py-3 focus:text-rail-navy focus:ring-2 focus:ring-rail-green focus:ring-offset-2"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-rail-border/30 bg-rail-navy text-rail-cream">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-20 lg:px-8">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:ring-offset-2 focus-visible:ring-offset-rail-navy"
            aria-label="Railway Tickets home"
          >
            <RailMark />
            <span className="text-lg font-semibold tracking-tight sm:text-xl">Railway Tickets</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={`relative inline-flex min-h-11 items-center rounded-sm px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:ring-offset-2 focus-visible:ring-offset-rail-navy ${
                  isActive(link.href)
                    ? "text-rail-cream after:absolute after:inset-x-3 after:bottom-2 after:h-0.5 after:rounded-full after:bg-rail-green"
                    : "text-rail-cream/80 hover:text-rail-cream"
                }`}
              >
                {link.label}
              </Link>
            ))}

            {isAuthenticated ? (
              <div className="ml-2 flex items-center gap-3">
                <span className="max-w-40 truncate text-xs text-rail-cream/80" title={userName}>
                  {userName}
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex min-h-11 items-center justify-center rounded-sm border border-rail-border/50 px-4 text-sm font-semibold text-rail-cream transition-colors hover:bg-rail-cream/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:ring-offset-2 focus-visible:ring-offset-rail-navy"
                >
                  Log out
                </button>
              </div>
            ) : (
              <Link
                href="/register"
                aria-current={isActive("/register") ? "page" : undefined}
                className="inline-flex min-h-11 items-center justify-center rounded-sm bg-rail-green px-5 text-sm font-semibold text-white transition-colors hover:bg-rail-green/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:ring-offset-2 focus-visible:ring-offset-rail-navy"
              >
                Register
              </Link>
            )}
          </nav>

          <button
            type="button"
            className="inline-flex min-h-11 w-11 items-center justify-center rounded-sm text-rail-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:ring-offset-2 focus-visible:ring-offset-rail-navy md:hidden"
            aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <MenuIcon isOpen={isMenuOpen} />
          </button>
        </div>

        {isMenuOpen ? (
          <nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            className="border-t border-rail-border/30 bg-rail-navy px-4 pb-5 pt-2 md:hidden"
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-1 sm:px-2">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={`flex min-h-12 items-center rounded-sm px-3 text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:ring-offset-2 focus-visible:ring-offset-rail-navy ${
                    isActive(link.href)
                      ? "border-l-2 border-rail-green bg-rail-cream/10 text-rail-cream"
                      : "text-rail-cream/85 hover:bg-rail-cream/10"
                  }`}
                >
                  {link.label}
                </Link>
              ))}

              {isAuthenticated ? (
                <>
                  <p className="mt-2 truncate px-3 text-xs text-rail-cream/70" title={userName}>
                    {userName}
                  </p>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="mt-1 inline-flex min-h-12 items-center justify-center rounded-sm border border-rail-border/50 px-5 text-base font-semibold text-rail-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:ring-offset-2 focus-visible:ring-offset-rail-navy"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <Link
                  href="/register"
                  aria-current={isActive("/register") ? "page" : undefined}
                  className="mt-2 inline-flex min-h-12 items-center justify-center rounded-sm bg-rail-green px-5 text-base font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rail-green focus-visible:ring-offset-2 focus-visible:ring-offset-rail-navy"
                >
                  Register
                </Link>
              )}
            </div>
          </nav>
        ) : null}
      </header>
    </>
  );
}
