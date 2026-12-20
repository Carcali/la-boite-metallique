"use client";

import { ExternalLink } from "lucide-react";
import Image from "next/image";
import { Tabs } from "radix-ui";
import type { ReactNode } from "react";

import type { ScanUrls } from "@/lib/photos/queries";

import styles from "./photo-scans.module.scss";

type PhotoScansProps = {
  label: string;
  front: ScanUrls & { width: number; height: number };
  back: ScanUrls | null;
  /** Shown under the images: add, replace or remove the back (editors). */
  backControls?: ReactNode;
};

// The scanned photo: the front, and its back (handwritten notes) when there is
// one, in two tabs (Radix: arrow keys, screen readers).
export function PhotoScans({
  label,
  front,
  back,
  backControls,
}: PhotoScansProps) {
  const frontScan = (
    <Scan urls={front} alt={back ? `${label} (recto)` : label}>
      <Image
        // Made at import (1600 px WebP) and served by a signed URL.
        unoptimized
        priority
        src={front.web}
        alt={back ? `${label} (recto)` : label}
        width={front.width}
        height={front.height}
        className={styles.image}
      />
    </Scan>
  );

  return (
    <div className={styles.scans}>
      {back ? (
        <Tabs.Root defaultValue="front" className={styles.tabs}>
          <Tabs.List aria-label="Face du scan" className={styles.tabList}>
            <Tabs.Trigger value="front" className={styles.tab}>
              Recto
            </Tabs.Trigger>
            <Tabs.Trigger value="back" className={styles.tab}>
              Verso
            </Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="front" className={styles.panel}>
            {frontScan}
          </Tabs.Content>
          <Tabs.Content value="back" className={styles.panel}>
            <Scan urls={back} alt={`${label} (verso)`}>
              <Image
                unoptimized
                src={back.web}
                alt={`${label} (verso)`}
                // Its size is not stored: the image takes the width it needs.
                width={0}
                height={0}
                className={`${styles.image} ${styles.unsized}`}
              />
            </Scan>
          </Tabs.Content>
        </Tabs.Root>
      ) : (
        frontScan
      )}
      {backControls}
    </div>
  );
}

function Scan({
  urls,
  alt,
  children,
}: {
  urls: ScanUrls;
  alt: string;
  children: ReactNode;
}) {
  return (
    <figure className={styles.figure}>
      <div className={styles.frame}>{children}</div>
      <figcaption>
        <a
          href={urls.original}
          target="_blank"
          rel="noreferrer"
          className={styles.original}
        >
          <ExternalLink aria-hidden size={14} />
          Ouvrir le fichier scanné
          <span className={styles.visuallyHidden}> ({alt}, nouvel onglet)</span>
        </a>
      </figcaption>
    </figure>
  );
}
