import "@fontsource-variable/dm-sans";
import "@fontsource-variable/bodoni-moda";
import "@fontsource-variable/bodoni-moda/wght-italic.css";
import "@fontsource/amiri/arabic-400.css";
import "./base.css";
import "./explore.css";
import "./work.css";
import "./profile.css";
import "./region.css";
import "./studio.css";
import "./intro.css";
import "./flow.css";
export const metadata = {
  title: "RIHLA | Al Dhafra",
  description:
    "RIHLA plans trips to Al Dhafra and sources travel supplies from local farms and family businesses, within your budget.",
  icons: { icon: "data:," },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
