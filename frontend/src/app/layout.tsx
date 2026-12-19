import type { Metadata, Viewport } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/bodoni-moda";
import "@fontsource-variable/bodoni-moda/wght-italic.css";
import "@fontsource/amiri/arabic-400.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AssistantDrawer } from "@/components/assistant/assistant-drawer";
import { MobileNav } from "@/components/shell/mobile-nav";
import { SiteFooter } from "@/components/shell/site-footer";
import { SiteHeader } from "@/components/shell/site-header";
import { AssistantProvider } from "@/providers/assistant-provider";
import { DataProvider } from "@/providers/data-provider";
import { TripProvider } from "@/providers/trip-provider";


export const metadata: Metadata = {
  title: { default: "RIHLA · Plan a day out in Al Dhafra", template: "%s · RIHLA" },
  description:
    "Turn one place you want to see in Al Dhafra into a practical day out with nearby independent businesses.",
};

export const viewport: Viewport = { themeColor: "#f3f3ef" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="pb-mobile-nav flex min-h-full flex-col">
        <DataProvider>
          <TripProvider>
            <AssistantProvider>
              <TooltipProvider>
                <SiteHeader />
                <main className="flex-1">{children}</main>
                <SiteFooter />
                <MobileNav />
                <AssistantDrawer />
                <Toaster position="top-right" offset={{ top: 76 }} mobileOffset={{ top: 72 }} richColors />
              </TooltipProvider>
            </AssistantProvider>
          </TripProvider>
        </DataProvider>
      </body>
    </html>
  );
}
