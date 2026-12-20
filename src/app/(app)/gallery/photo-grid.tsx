"use client";

import Link from "next/link";
import { useState, type MouseEvent } from "react";
import { RowsPhotoAlbum, type Photo } from "react-photo-album";
import "react-photo-album/rows.css";
import SSR from "react-photo-album/ssr";
import Lightbox, { type Slide } from "yet-another-react-lightbox";
import Captions from "yet-another-react-lightbox/plugins/captions";
import "yet-another-react-lightbox/plugins/captions.css";
import Counter from "yet-another-react-lightbox/plugins/counter";
import "yet-another-react-lightbox/plugins/counter.css";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";

import { joinNames } from "@/lib/photos/format";
// Type only: erased at build, the server-only module is not bundled.
import type { GalleryPhoto } from "@/lib/photos/queries";

import styles from "./photo-grid.module.scss";

/** Container widths (px) where the layout changes, also used on the server. */
const BREAKPOINTS = [360, 600, 900, 1200];

/** Thumbnails loaded at once (about the first rows on a wide screen). */
const EAGER_THUMBNAILS = 12;

/** Space between photos, in px (the layout is computed in JavaScript). */
const SPACING = 8;

/** Row height aimed at, smaller on a phone. */
function targetRowHeight(containerWidth: number): number {
  if (containerWidth < 600) return 140;
  if (containerWidth < 900) return 180;
  return 220;
}

// The viewer's texts, in French. Built outside JSX: "Zoom in" and the
// captions' labels come from the plugins and are not in the Labels type.
const LABELS = {
  Previous: "Photo précédente",
  Next: "Photo suivante",
  Close: "Fermer",
  Lightbox: "Visionneuse",
  Carousel: "diaporama",
  Slide: "photo",
  "Photo gallery": "Photos",
  "{index} of {total}": "{index} sur {total}",
  "Zoom in": "Agrandir",
  "Zoom out": "Réduire",
  "Show captions": "Afficher la légende",
  "Hide captions": "Masquer la légende",
};

type GridPhoto = Photo & { id: number };

/** A plain left click; a middle click or Ctrl+click opens the link instead. */
function isPlainClick(event: MouseEvent): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

type PhotoGridProps = {
  photos: GalleryPhoto[];
};

// Justified rows of thumbnails (react-photo-album), each a link to the
// photo's page; a plain click opens the viewer (yet-another-react-lightbox)
// on the current page's photos, with arrows, keyboard, swipe and zoom.
export function PhotoGrid({ photos }: PhotoGridProps) {
  // Index of the photo shown in the viewer, -1 when it is closed.
  const [index, setIndex] = useState(-1);

  const gridPhotos: GridPhoto[] = photos.map((photo) => ({
    id: photo.id,
    key: String(photo.id),
    src: photo.thumbUrl,
    width: photo.width,
    height: photo.height,
    alt: photo.label,
    href: `/photos/${photo.id}`,
  }));

  const slides: Slide[] = photos.map((photo) => {
    const when = [photo.date, photo.place].filter(Boolean).join(" · ");
    return {
      src: photo.web.url,
      width: photo.web.width,
      height: photo.web.height,
      alt: photo.label,
      // The title goes in the caption, below: the counter is top left.
      description: (
        <span className={styles.caption}>
          <strong className={styles.title}>{photo.label}</strong>
          {when && <span>{when}</span>}
          {photo.people.length > 0 && (
            <span>Avec {joinNames(photo.people)}</span>
          )}
          {photo.caption && <span>{photo.caption}</span>}
          <Link
            href={`/photos/${photo.id}`}
            className={styles.recordLink}
            // Closed first: the page stays in the DOM (hidden) after leaving it.
            onClick={() => setIndex(-1)}
          >
            Ouvrir la fiche
          </Link>
        </span>
      ),
    };
  });

  return (
    <>
      {/* Lays out the grid for each breakpoint on the server, so that the
          photos show before JavaScript measures the page. */}
      <SSR breakpoints={BREAKPOINTS}>
        <RowsPhotoAlbum
          photos={gridPhotos}
          breakpoints={BREAKPOINTS}
          targetRowHeight={targetRowHeight}
          spacing={SPACING}
          componentsProps={{
            image: ({ index: photoIndex }) => ({
              loading: photoIndex < EAGER_THUMBNAILS ? "eager" : "lazy",
              className: styles.image,
            }),
            link: { className: styles.link },
          }}
          onClick={({ event, index: photoIndex }) => {
            if (!isPlainClick(event)) return;
            event.preventDefault();
            setIndex(photoIndex);
          }}
        />
      </SSR>

      <Lightbox
        open={index >= 0}
        index={index}
        close={() => setIndex(-1)}
        on={{ view: ({ index: viewed }) => setIndex(viewed) }}
        slides={slides}
        plugins={[Captions, Counter, Zoom]}
        captions={{ descriptionTextAlign: "start", descriptionMaxLines: 6 }}
        labels={LABELS}
      />
    </>
  );
}
