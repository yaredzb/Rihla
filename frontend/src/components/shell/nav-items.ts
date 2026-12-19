import { CalendarCheck, Compass, Map, MapPinned, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; short: string; icon: LucideIcon };

// Visitor destinations in the order a first-time visitor uses them.
// The assistant is not a destination: it lives in the floating button.
export const navItems: NavItem[] = [
  { href: "/", label: "Explore", short: "Explore", icon: Compass },
  { href: "/discover", label: "Discover", short: "Discover", icon: Map },
  { href: "/trip", label: "My trip", short: "My trip", icon: MapPinned },
  { href: "/bookings", label: "Bookings", short: "Bookings", icon: CalendarCheck },
];

export const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);
