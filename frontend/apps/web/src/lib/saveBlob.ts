/** FileSaver.js's figure: WebKit can read a download's Blob URL long after the click, and freeing it early empties the file. */
const BLOB_URL_LIFETIME_MS = 40_000;

/** Save a Blob to the person's device through a temporary link. Nothing leaves the browser. */
export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), BLOB_URL_LIFETIME_MS);
}
