import * as maplibregl from "maplibre-gl";

// Turbopack does not bundle MapLibre's module worker, so serve the package's
// own worker file from /public (copied on install, see package.json).
if (typeof window !== "undefined") maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

export { maplibregl };
