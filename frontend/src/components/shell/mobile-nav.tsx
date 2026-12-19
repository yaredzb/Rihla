"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Store } from "lucide-react";
import { cn } from "@/lib/utils";
import { useData } from "@/providers/data-provider";
import { useTrip } from "@/providers/trip-provider";
import { isActive, navItems } from "./nav-items";

export function MobileNav() {
  const pathname = usePathname();
  const { trip } = useTrip();
  const { account } = useData();
  // Signed-out visitors see the business entry in place of Bookings.
  const items = account
    ? navItems
    : [...navItems.slice(0, 3), { href: "/business", label: "Business", short: "Business", icon: Store }];

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-md grid-cols-4">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground",
                  active && "text-garnet",
                )}
              >
                <span className={cn("relative grid h-7 w-12 place-items-center rounded-full transition-colors", active && "bg-garnet/10")}>
                  <Icon className="size-5" />
                  {item.href === "/trip" && trip.stops.length > 0 && (
                    <span className="absolute -top-0.5 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-copper px-1 text-[10px] font-semibold text-paper">
                      {trip.stops.length}
                    </span>
                  )}
                </span>
                {item.short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
