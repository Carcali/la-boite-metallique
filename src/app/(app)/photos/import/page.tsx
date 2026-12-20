import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/guards";
import { formatFileSize, MAX_UPLOAD_BYTES } from "@/lib/photos/upload";
import { EDITOR_ROLES } from "@/lib/roles";

import { PhotoImporter } from "./photo-importer";

export const metadata: Metadata = {
  title: "Importer des scans",
};

// Add: scans go from the browser straight to storage, then the server makes
// their thumbnails and creates the photos.
export default async function ImportPhotosPage() {
  await requireRole(...EDITOR_ROLES);

  return (
    <>
      <PageHeader
        title="Importer des scans"
        description={`JPEG ou PDF (une photo par fichier), ${formatFileSize(MAX_UPLOAD_BYTES)} maximum chacun.`}
        back={{ href: "/gallery", label: "Galerie" }}
      />
      <PhotoImporter />
    </>
  );
}
