// Browser side of an upload: sends a file to the signed URL the server gave.
// Used by the import page and by the back scan of a photo.

export const SEND_FAILED =
  "L’envoi a échoué : vérifiez la connexion, puis réessayez.";

/**
 * Sends a file to its signed URL. XMLHttpRequest rather than fetch: it is
 * the only one that reports the progress of an upload.
 */
export function sendFile(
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
