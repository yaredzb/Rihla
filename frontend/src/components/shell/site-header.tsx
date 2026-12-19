"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Store } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";
import { AccountMenu } from "./account-menu";
import { isActive, navItems } from "./nav-items";
import { NewsFeed } from "./news-feed";

export function SiteHeader() {
  const pathname = usePathname();
  const { trip } = useTrip();
  const { account, loading } = useData();
  const overHero = pathname === "/";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // On the home page the header floats over the full-height photo until you scroll.
  const clear = overHero && !scrolled;

  return (
    <header
      className={cn(
        "top-0 z-40 w-full transition-colors duration-300",
        overHero ? "fixed" : "sticky",
        clear ? "bg-transparent text-paper" : "border-b bg-background/90 backdrop-blur-md",
      )}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Logo tone={clear ? "light" : "brand"} />

        <nav aria-label="Primary" className="hidden flex-1 items-center justify-center gap-1 md:flex">
          {navItems.map((item) => {
            const active = isActive(pathname, item.href);
            if (item.href === "/bookings" && !account) return null;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-9 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors",
                  clear ? "text-paper/80 hover:bg-paper/10 hover:text-paper" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  active && (clear ? "bg-paper/15 text-paper" : "bg-secondary text-garnet"),
                )}
              >
                {item.label}
                {item.href === "/trip" && trip.stops.length > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-copper px-1.5 text-[11px] font-semibold text-paper">
                    {trip.stops.length}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Link
            href="/business"
            className={cn(
              "hidden h-9 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors sm:flex",
              clear ? "text-paper/80 hover:bg-paper/10 hover:text-paper" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <Store className="size-4" /> For businesses
          </Link>
          <NewsFeed tone={clear ? "light" : "brand"} />
          {!loading && !account ? (
            <Link
              href="/account"
              className={cn(
                buttonVariants({ size: "default" }),
                "rounded-full px-5",
                clear && "bg-paper text-garnet hover:bg-paper/90",
              )}
            >
              Sign in
            </Link>
          ) : (
            <AccountMenu />
          )}
        </div>
      </div>
    </header>
  );
}
