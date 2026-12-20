"use client";

import { CircleAlert, FileImage, Upload } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";

import { Button } from "@/components/ui/button";
import { completePhotoUpload, requestPhotoUpload } from "@/lib/photos/actions";
import {
  ACCEPTED_EXTENSIONS,
  formatFileSize,
  MAX_UPLOAD_BYTES,
  tooLargeMessage,
  typeFromFilename,
  UNSUPPORTED_TYPE_MESSAGE,
} from "@/lib/photos/upload";

import styles from "./photo-importer.module.scss";

type Status = "waiting" | "uploading" | "processing" | "done" | "error";

type Item = {
  id: string;
  name: string;
  size: number;
  status: Status;
  /** Share of the file sent, 0 to 100. */
  progress: number;
  error?: string;
  thumbUrl?: string;
};

/** Files sent to storage at the same time. */
const PARALLEL_UPLOADS = 3;

const SEND_FAILED = "L’envoi a échoué : vérifiez la connexion, puis réessayez.";

/**
 * Sends a file to its signed URL. XMLHttpRequest rather than fetch: it is
 * the only one that reports the progress of an upload.
 */
function sendFile(
  url: string,
  file: File,
  contentType: string,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    // Must be the type the URL was signed for.
    request.setRequestHeader("Content-Type", contentType);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onload = () =>
      request.status >= 200 && request.status < 300
        ? resolve()
        : reject(new Error(`Upload refused: ${request.status}`));
    request.onerror = () => reject(new Error("Network error"));
    request.send(file);
  });
}

function rejectionMessage({ file, errors }: FileRejection): string {
  if (errors.some((error) => error.code === "file-too-large")) {
    return tooLargeMessage(file.size);
  }
  return UNSUPPORTED_TYPE_MESSAGE;
}

// Several scans at once: each one is sent straight to storage, then the server
// makes its thumbnails. Each file has its own row and status.
export function PhotoImporter() {
  const [items, setItems] = useState<Item[]>([]);
  const queue = useRef<{ id: string; file: File }[]>([]);
  const runningCount = useRef(0);

  const update = useCallback((id: string, changes: Partial<Item>) => {
    setItems((previous) =>
      previous.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    );
  }, []);

  const importFile = useCallback(
    async (id: string, file: File) => {
      try {
        update(id, { status: "uploading" });
        // Some systems leave the type empty: the extension says it then.
        const type = file.type || typeFromFilename(file.name) || "";
        const ticket = await requestPhotoUpload({
          filename: file.name,
          type,
          size: file.size,
        });
        if ("error" in ticket) {
          update(id, { status: "error", error: ticket.error });
          return;
        }
        let lastPercent = -1;
        await sendFile(ticket.url, file, type, (percent) => {
          // One render per percent at most.
          if (percent === lastPercent) return;
          lastPercent = percent;
          update(id, { progress: percent });
        });
        update(id, { status: "processing", progress: 100 });
        const result = await completePhotoUpload({
          key: ticket.key,
          filename: file.name,
        });
        if ("error" in result) {
          update(id, { status: "error", error: result.error });
        } else {
          update(id, { status: "done", thumbUrl: result.photo.thumbUrl });
        }
      } catch {
        update(id, { status: "error", error: SEND_FAILED });
      }
    },
    [update],
  );

  // Up to PARALLEL_UPLOADS workers, each taking files from the queue until
  // it is empty. Files added meanwhile are picked up by the running workers.
  const startNext = useCallback(() => {
    const work = async () => {
      while (queue.current.length > 0) {
        const next = queue.current.shift()!;
        await importFile(next.id, next.file);
      }
      runningCount.current--;
    };
    while (
      runningCount.current < PARALLEL_UPLOADS &&
      runningCount.current < queue.current.length
    ) {
      runningCount.current++;
      void work();
    }
  }, [importFile]);

  const onDrop = useCallback(
    (accepted: File[], rejections: FileRejection[]) => {
      const added = accepted.map((file) => ({ id: crypto.randomUUID(), file }));
      setItems((previous) => [
        ...previous,
        ...added.map(({ id, file }) => ({
          id,
          name: file.name,
          size: file.size,
          status: "waiting" as const,
          progress: 0,
        })),
        ...rejections.map((rejection) => ({
          id: crypto.randomUUID(),
          name: rejection.file.name,
          size: rejection.file.size,
          status: "error" as const,
          progress: 0,
          error: rejectionMessage(rejection),
        })),
      ]);
      queue.current.push(...added);
      startNext();
    },
    [startNext],
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: ACCEPTED_EXTENSIONS,
    maxSize: MAX_UPLOAD_BYTES,
    multiple: true,
    // The drop zone only receives dropped files; the button opens the file
    // picker (a real button: reachable with the keyboard, read correctly).
    noClick: true,
    noKeyboard: true,
  });

  const isBusy = items.some((item) =>
    ["waiting", "uploading", "processing"].includes(item.status),
  );
  // Leaving the page would stop the uploads: the browser asks first.
  useEffect(() => {
    if (!isBusy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isBusy]);

  const doneCount = items.filter((item) => item.status === "done").length;
  const errorCount = items.filter((item) => item.status === "error").length;

  return (
    <div className={styles.layout}>
      <div
        {...getRootProps({
          className: styles.dropzone,
          "data-active": isDragActive || undefined,
        })}
      >
        <input {...getInputProps({ "aria-label": "Scans à importer" })} />
        <Upload aria-hidden size={28} className={styles.dropIcon} />
        <p className={styles.dropText}>
          {isDragActive
            ? "Déposez les fichiers ici."
            : "Glissez vos scans ici, ou"}
        </p>
        <Button type="button" variant="secondary" onClick={open}>
          Choisir des fichiers
        </Button>
      </div>

      {items.length > 0 && (
        <>
          <p className={styles.summary} role="status">
            {doneCount} importé{doneCount > 1 ? "s" : ""} sur {items.length}
            {errorCount > 0 &&
              `, ${errorCount} refusé${errorCount > 1 ? "s" : ""}`}
            {isBusy && " : import en cours…"}
          </p>
          <ul className={styles.list} aria-label="Fichiers importés">
            {items.map((item) => (
              <ImportRow key={item.id} item={item} />
            ))}
          </ul>
          {doneCount > 0 && !isBusy && (
            <p>
              <Link href="/gallery">Voir les photos dans la galerie</Link>
            </p>
          )}
        </>
      )}
    </div>
  );
}

const STATUS_LABELS: Record<Exclude<Status, "error">, string> = {
  waiting: "En attente",
  uploading: "Envoi",
  processing: "Création des miniatures…",
  done: "Importé",
};

function ImportRow({ item }: { item: Item }) {
  return (
    <li className={styles.row} data-status={item.status}>
      {item.thumbUrl ? (
        <Image
          unoptimized
          src={item.thumbUrl}
          // The name is next to it: the image adds nothing for a screen reader.
          alt=""
          width={48}
          height={48}
          className={styles.thumb}
        />
      ) : (
        <span className={styles.placeholder} aria-hidden>
          {item.status === "error" ? (
            <CircleAlert size={20} />
          ) : (
            <FileImage size={20} />
          )}
        </span>
      )}
      <div className={styles.details}>
        <span className={styles.name}>{item.name}</span>
        <span className={styles.meta}>
          {formatFileSize(item.size)} ·{" "}
          {item.status === "error" ? (
            <span className={styles.error}>{item.error}</span>
          ) : item.status === "uploading" ? (
            `${STATUS_LABELS.uploading} ${item.progress} %`
          ) : (
            STATUS_LABELS[item.status]
          )}
        </span>
        {item.status === "uploading" && (
          <progress
            className={styles.progress}
            max={100}
            value={item.progress}
            aria-label={`Envoi de ${item.name}`}
          />
        )}
      </div>
    </li>
  );
}
