"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { useAssistant } from "@/providers/assistant-provider";
import { useData } from "@/providers/data-provider";

const columns = [
  {
    title: "Plan",
    links: [
      { href: "/", label: "Explore Al Dhafra" },
      { href: "/#agent", label: "The AI agent" },
      { href: "/discover", label: "Discover map" },
      { href: "/#calendar", label: "Events calendar" },
      { href: "/trip", label: "My trip" },
      { href: "/#sample", label: "Sample itinerary" },
    ],
  },
  {
    title: "Visitors",
    links: [
      { href: "/account", label: "Sign in" },
      { href: "/bookings", label: "My bookings" },
      { href: "/messages", label: "Messages" },
      { href: "/#how", label: "How it works" },
    ],
  },
  {
    title: "Businesses",
    links: [
      { href: "/#local", label: "Family businesses" },
      { href: "/business/register", label: "Register" },
      { href: "/account?next=/business", label: "Business sign in" },
      { href: "/business", label: "Workspace" },
    ],
  },
  {
    title: "Regions",
    links: [
      { href: "/discover?region=Oasis", label: "Liwa Oasis" },
      { href: "/discover?region=Sands", label: "Empty Quarter" },
      { href: "/discover?region=Coast", label: "Coast & islands" },
      { href: "/discover?region=Heartland", label: "Madinat Zayed" },
    ],
  },
];

// Deterministic star field (no Math.random → no hydration mismatch)
const stars = Array.from({ length: 70 }, (_, i) => {
  const x = (i * 197.3) % 1440;
  const y = 150 + ((i * 89.7) % 260);
  const r = i % 7 === 0 ? 1.6 : i % 3 === 0 ? 1.1 : 0.7;
  return { x, y, r, o: 0.25 + ((i * 37) % 60) / 100 };
});

function Landscape() {
  return (
    <svg aria-hidden viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
      <defs>
        <linearGradient id="ft-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.12" stopColor="#3a1626" />
          <stop offset="0.42" stopColor="#1d2c3a" />
          <stop offset="0.7" stopColor="#123743" />
        </linearGradient>
        <radialGradient id="ft-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.95" />
          <stop offset="0.18" stopColor="#e6a35c" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#94523f" stopOpacity="0.18" />
          <stop offset="1" stopColor="#94523f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ft-rim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0.25" stopColor="#c98a5e" stopOpacity="0" />
          <stop offset="0.5" stopColor="#e7b37f" stopOpacity="0.7" />
          <stop offset="0.75" stopColor="#c98a5e" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ft-fore" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f2f39" />
          <stop offset="1" stopColor="#081d24" />
        </linearGradient>
      </defs>

      <rect width="1440" height="900" fill="url(#ft-sky)" />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#f3f3ef" opacity={s.o} />
      ))}
      {/* crescent */}
      <path d="M1180 230a26 26 0 1 0 22 40a21 21 0 1 1 -22 -40Z" fill="#f3e6d2" opacity="0.85" />

      {/* far dunes */}
      <path d="M0 470 C 180 430 300 455 460 440 S 760 400 920 430 S 1240 410 1440 440 V900 H0Z" fill="#2b4654" opacity="0.75" />
      {/* mid dunes */}
      <path d="M0 540 C 160 500 330 520 520 505 S 820 470 1000 500 S 1300 520 1440 495 V900 H0Z" fill="#1d3d49" />
      {/* lit ridge */}
      <path d="M420 590 C 560 555 660 548 720 552 S 900 566 1040 590" fill="none" stroke="url(#ft-rim)" strokeWidth="2.5" />
      {/* foreground dunes */}
      <path d="M0 600 C 200 570 380 590 560 585 S 840 548 1020 575 S 1320 610 1440 585 V900 H0Z" fill="url(#ft-fore)" />

      {/* glow, tent and lantern */}
      <circle className="rihla-flicker" cx="742" cy="556" r="170" fill="url(#ft-glow)" />
      <g transform="translate(670 520)">
        <path d="M0 48 L34 6 L46 0 L58 6 L98 48 Z" fill="#071a20" />
        <path d="M40 48 L52 22 L62 48 Z" fill="#c4825a" opacity="0.65" />
        <path d="M0 48 L34 6 L46 0 L58 6 L98 48" fill="none" stroke="#e7b37f" strokeOpacity="0.45" strokeWidth="1.2" />
      </g>
      <g transform="translate(784 538)">
        <line x1="0" y1="-2" x2="0" y2="30" stroke="#071a20" strokeWidth="2" />
        <rect x="-5" y="-12" width="10" height="13" rx="2" fill="#ffd9a0" className="rihla-flicker" />
        <circle cx="0" cy="-6" r="10" fill="#ffd9a0" opacity="0.35" className="rihla-flicker" />
      </g>
      {/* palms on the left ridge */}
      <g fill="#071a20" opacity="0.9">
        <path d="M206 586 q3 -40 -2 -70 l4 0 q6 30 2 70Z" />
        <path d="M206 518 q-26 -6 -40 8 q18 -16 40 -10 q-14 -18 -34 -14 q22 -6 36 10 q4 -22 26 -26 q-18 10 -20 26 q20 -12 40 -2 q-24 -4 -38 8 q22 0 32 14 q-16 -12 -42 -14Z" />
        <path d="M246 592 q2 -28 -2 -50 l3 0 q5 22 2 50Z" />
        <path d="M246 544 q-18 -4 -28 6 q12 -12 28 -7 q-10 -13 -24 -10 q16 -4 26 7 q3 -16 19 -18 q-13 7 -15 18 q14 -8 28 -1 q-17 -3 -27 6 q16 0 23 10 q-12 -9 -30 -11Z" />
      </g>
    </svg>
  );
}

export function SiteFooter() {
  const { setOpen } = useAssistant();
  const pathname = usePathname();
  const { account, loading } = useData();
  if (pathname === "/discover") return null; // the map page is full-screen
  if (pathname === "/account" && (loading || !account)) return null; // sign in / sign up: photo and form only

  return (
    <footer className="relative mt-24 overflow-hidden text-paper">
      <Landscape />

      {/* Torn paper edge: the page above tears open onto the desert night */}
      <svg aria-hidden viewBox="0 0 1440 120" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-[70px] w-full sm:h-[110px]">
        <defs>
          <filter id="ft-tear" x="-5%" y="-20%" width="110%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035 0.45" numOctaves="3" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="14" />
          </filter>
        </defs>
        <path
          filter="url(#ft-tear)"
          d="M0 0 H1440 V62 C1340 84 1260 48 1160 70 S980 96 880 70 S700 40 600 74 S420 100 320 70 S120 50 0 78 Z"
          fill="#fbfbf9"
          opacity="0.9"
        />
        <path
          filter="url(#ft-tear)"
          d="M0 0 H1440 V52 C1340 74 1260 38 1160 60 S980 86 880 60 S700 30 600 64 S420 90 320 60 S120 40 0 68 Z"
          fill="var(--background)"
        />
      </svg>

      <div className="relative mx-auto flex min-h-[640px] max-w-7xl flex-col justify-end px-4 pt-[260px] pb-8 sm:min-h-[720px] sm:px-6 lg:min-h-[760px]">
        <div className="grid gap-10 lg:grid-cols-[1fr_240px_1.5fr] lg:items-end">
          <div>
            <Logo tone="light" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-paper/75">
              One place you want to see, turned into a full day in Al Dhafra — with the farms, kitchens and makers along your way.
            </p>
            <button
              onClick={() => setOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-paper/30 bg-paper/5 px-4 py-2 text-sm text-paper backdrop-blur-sm transition-colors hover:bg-paper/15"
            >
              Ask RIHLA <ArrowRight className="size-4" />
            </button>
          </div>

          {/* Space for the lantern */}
          <div className="hidden lg:block" aria-hidden />

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
            {columns.map((c) => (
              <div key={c.title}>
                <h2 className="font-sans text-xs font-semibold tracking-[0.18em] text-paper uppercase">{c.title}</h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {c.links.map((l) => (
                    <li key={l.href + l.label}>
                      <Link href={l.href} className="text-paper/65 transition-colors hover:text-paper">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-paper/15 pt-6 text-xs text-paper/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © 2026 RIHLA · <span lang="ar">رحلة الظفرة</span> · Pilot demo: businesses, prices and stock are fictional.
          </p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-1">
            <Link href="/about" className="hover:text-paper">
              About & photo credits
            </Link>
            <span>Map © OpenStreetMap</span>
            <span>Al Dhafra, Abu Dhabi</span>
          </nav>
        </div>
      </div>
    </footer>
  );
}
