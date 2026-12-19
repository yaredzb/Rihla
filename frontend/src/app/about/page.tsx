import { photos } from "@/lib/photos";

export const metadata = { title: "About & credits" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-semibold">About RIHLA</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
        RIHLA helps visitors to Al Dhafra turn one place they want to see into a practical day out with nearby
        independent businesses. This is a local pilot: businesses, prices and stock are fictional, reviews are
        self-reported, and nothing is booked or paid for outside the demo.
      </p>

      <h2 className="mt-12 text-xl font-semibold">How plans are calculated</h2>
      <p className="mt-3 leading-relaxed text-muted-foreground">
        Routes use a town-level road matrix. Supplier choices are solved with OR-Tools CP-SAT, balancing price, time and
        spending with independent suppliers according to the priority you choose. Times are modelled estimates and not
        suitable for navigation.
      </p>

      <h2 className="mt-12 text-xl font-semibold">Credits</h2>
      <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
        <li>
          Road distances and route shapes from OSRM using © OpenStreetMap contributors (ODbL). Coastline from Natural
          Earth.
        </li>
        {Object.entries(photos).map(([k, p]) => (
          <li key={k}>
            <a href={p.url} target="_blank" rel="noreferrer" className="text-foreground underline underline-offset-4">
              {p.title}
            </a>{" "}
            by {p.author}, {p.license}
            {p.note ? ` (${p.note})` : ""}. Resized and cropped.
          </li>
        ))}
        <li>Other images are original illustrations made for the demo.</li>
      </ul>
    </div>
  );
}
