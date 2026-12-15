import "@fontsource-variable/dm-sans";
import "@fontsource-variable/bodoni-moda";
import "@fontsource-variable/bodoni-moda/wght-italic.css";
import "./base.css";
import "./explore.css";
import "./work.css";
import "./profile.css";
export const metadata = {
  title: "RIHLA | Al Dhafra",
  description: "Explore Al Dhafra and plan a locally sourced journey.",
  icons: { icon: "data:," },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
