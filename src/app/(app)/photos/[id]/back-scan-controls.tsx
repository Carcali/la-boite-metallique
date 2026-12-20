"use client";

import { Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";

import { DeleteDialog } from "@/components/delete-dialog";
import { Button } from "@/components/ui/button";
import type { DeleteState } from "@/lib/action-state";
import type { UploadTicket } from "@/lib/photos/actions";
import { SEND_FAILED, sendFile } from "@/lib/photos/send-file";
import {
  MAX_UPLOAD_BYTES,
  tooLargeMessage,
  typeFromFilename,
  UNSUPPORTED_TYPE_MESSAGE,
} from "@/lib/photos/upload";

import styles from "./back-scan-controls.module.scss";

type BackScanControlsProps = {
  hasBack: boolean;
  /** requestBackUpload bound to the photo's id. */
  requestUpload: (request: {
    filename: string;
    type: string;
    size: number;
  }) => Promise<UploadTicket>;
  /** completeBackUpload bound to the photo's id. */
  completeUpload: (upload: { key: string }) => Promise<{ error?: string }>;
  /** removeBackScan bound to the photo's id. */
  removeAction: (state: DeleteState) => Promise<DeleteState>;
};

type Progress =
  | { step: "idle"; message?: string; error?: string }
  | { step: "uploading"; percent: number }
  | { step: "processing" };

// Adds, replaces or removes the back of a photo (handwritten notes): the
// same steps as an import, for one file sent from the photo's page.
export function BackScanControls({
  hasBack,
  requestUpload,
  completeUpload,
  removeAction,
}: BackScanControlsProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<Progress>({ step: "idle" });
  const isBusy = progress.step !== "idle";

  async function upload(file: File) {
    const type = file.type || typeFromFilename(file.name) || "";
    // Checked on the server too: here only to answer at once.
    if (!typeFromFilename(file.name)) {
      setProgress({ step: "idle", error: UNSUPPORTED_TYPE_MESSAGE });
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setProgress({ step: "idle", error: tooLargeMessage(file.size) });
      return;
    }
    try {
      setProgress({ step: "uploading", percent: 0 });
      const ticket = await requestUpload({
        filename: file.name,
        type,
        size: file.size,
      });
      if ("error" in ticket) {
        setProgress({ step: "idle", error: ticket.error });
        return;
      }
      await sendFile(ticket.url, file, type, (percent) =>
        setProgress({ step: "uploading", percent }),
      );
      setProgress({ step: "processing" });
      // The page is refreshed by the action: the back shows up in its tab.
      const result = await completeUpload({ key: ticket.key });
      setProgress(
        result.error
          ? { step: "idle", error: result.error }
          : { step: "idle", message: "Verso enregistré." },
      );
    } catch {
      setProgress({ step: "idle", error: SEND_FAILED });
    }
  }

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Emptied: choosing the same file again still triggers a change.
    event.target.value = "";
    if (file) void upload(file);
  }

  return (
    <div className={styles.controls}>
      <div className={styles.buttons}>
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.pdf,image/jpeg,application/pdf"
          aria-label="Scan du verso"
          // Reached through the button: not a second stop for the Tab key.
          tabIndex={-1}
          className={styles.input}
          onChange={onChange}
          disabled={isBusy}
        />
        <Button
          variant="secondary"
          size="sm"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
        >
          <Upload aria-hidden size={14} />
          {hasBack ? "Remplacer le verso" : "Ajouter le verso"}
        </Button>
        {hasBack && (
          <DeleteDialog
            action={removeAction}
            title="Retirer le verso ?"
            description="Le scan du verso sera définitivement supprimé. Le recto et les informations de la photo sont conservés."
            actionLabel="Retirer le verso"
            isCompact
          />
        )}
        {/* Always in the page, even empty: screen readers announce changes. */}
        <span className={styles.status} role="status">
          {progress.step === "uploading" &&
            `Envoi du verso : ${progress.percent} %`}
          {progress.step === "processing" && "Création des miniatures…"}
          {progress.step === "idle" && progress.message}
        </span>
      </div>
      {progress.step === "idle" && progress.error && (
        <p className={styles.error} role="alert">
          {progress.error}
        </p>
      )}
      {!hasBack && progress.step === "idle" && !progress.error && (
        <p className={styles.hint}>
          Le dos de la photo, s’il porte des annotations : JPEG ou PDF, 25 Mo
          maximum.
        </p>
      )}
    </div>
  );
}
