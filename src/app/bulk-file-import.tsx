"use client";

import { useEffect, useRef, useState } from "react";
import { CAPTURE_FILE_ACCEPT, classifyCaptureFile } from "@/domain/capture-file";
import { readImageDirectory as readDirectory, type ImageDirectoryPicker } from "./read-image-directory";
import { storageQuotaWarningForImport, storageQuotaWarningText } from "./storage-quota-warning";
import { abortable } from "@/lib/abortable";
import { Button, type ButtonSize } from "@/components/ui/primitives/button";
import { useTranslations } from "@/i18n/use-translations";

type Props = {
  /** The trigger's size; the caller's className only places it. */
  buttonSize?: ButtonSize;
  buttonClassName?: string;
  disabled?: boolean;
  defaultCollectionName?: string;
  onBusyChange: (busy: boolean) => void;
  onSelect: (files: File[], collectionName: string, quotaWarning: string | null) => void;
};
export function BulkFileImport({ buttonSize, buttonClassName, disabled = false, defaultCollectionName = "", onBusyChange, onSelect }: Props) {
  const filesInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const readingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const t = useTranslations("FileImport");
  const quotaText = useTranslations("StorageQuotaWarning");
  const [reading, setReading] = useState<{ name: string; count: number; currentName: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const locked = reading !== null;

  useEffect(() => {
    onBusyChange(locked);
    return () => onBusyChange(false);
  }, [locked, onBusyChange]);

  async function prepare(files: File[], folderName: string | undefined, signal: AbortSignal) {
    signal.throwIfAborted();
    if (!files.length) {
      setStatus(t("emptyFolder"));
      return;
    }
    const total = files.reduce((sum, file) => classifyCaptureFile(file).kind === "unsupported" ? sum : sum + file.size, 0);
    const quotaWarning = await abortable(storageQuotaWarningForImport(total), signal);
    signal.throwIfAborted();
    const collectionName = defaultCollectionName || folderName || "";
    onSelect(files, collectionName, quotaWarning ? storageQuotaWarningText(quotaText, quotaWarning) : null);
  }

  async function chooseFolder() {
    const picker = (window as Window & { showDirectoryPicker?: ImageDirectoryPicker }).showDirectoryPicker;
    if (!picker) {
      folderInput.current?.click();
      return;
    }
    if (readingRef.current) return;
    readingRef.current = true;
    const controller = new AbortController();
    abortRef.current = controller;
    setCancelling(false);
    setError(null);
    setStatus(null);
    setReading({ name: "the selected folder", count: 0, currentName: "" });
    try {
      const directory = await abortable(picker.call(window, { mode: "read", id: "keepall-import-folder" }), controller.signal);
      setReading({ name: directory.name, count: 0, currentName: "" });
      const files = await abortable(readDirectory(directory, (count, currentName) => setReading({ name: directory.name, count, currentName }), controller.signal), controller.signal);
      await prepare(files, directory.name, controller.signal);
    } catch (caught) {
      if (controller.signal.aborted) setStatus(t("folderCancelled"));
      else if (!(caught instanceof DOMException && caught.name === "AbortError")) {
        setError(t("folderError"));
      }
    } finally {
      readingRef.current = false;
      abortRef.current = null;
      setCancelling(false);
      setReading(null);
    }
  }

  async function onFiles(files: FileList | null, folder: boolean) {
    if (!files?.length || readingRef.current) return;
    readingRef.current = true;
    const controller = new AbortController();
    abortRef.current = controller;
    setCancelling(false);
    setError(null);
    setStatus(null);
    setReading({ name: folder ? t("selectedFolder") : t("selectedFiles"), count: files.length, currentName: "" });
    try {
      const selected = Array.from(files);
      const folderName = folder ? selected[0].webkitRelativePath?.split("/")[0] || t("importedFiles") : undefined;
      await prepare(selected, folderName, controller.signal);
    } catch {
      if (controller.signal.aborted) setStatus(t("selectionCancelled"));
      else setError(t("filesError"));
    } finally {
      readingRef.current = false;
      abortRef.current = null;
      setCancelling(false);
      setReading(null);
    }
  }

  return (
    <div className="grid gap-3">
      <Button size={buttonSize} className={buttonClassName} disabled={disabled || locked} onClick={() => filesInput.current?.click()}>{t("importFiles")}</Button>
      <Button size={buttonSize} className={buttonClassName} disabled={disabled || locked} onClick={() => void chooseFolder()}>{t("importFolder")}</Button>
      <input
        ref={filesInput} hidden aria-hidden="true" tabIndex={-1} type="file" multiple accept={CAPTURE_FILE_ACCEPT} data-bulk-files
        onChange={(event) => { void onFiles(event.target.files, false); event.target.value = ""; }}
      />
      <input
        ref={folderInput} hidden aria-hidden="true" tabIndex={-1} type="file" multiple
        {...({ webkitdirectory: "", directory: "" } as Record<string, string>)}
        onChange={(event) => { void onFiles(event.target.files, true); event.target.value = ""; }}
      />
      {reading ? <div className="rounded-input border border-border-control p-3">
        <progress aria-label={t("progressLabel")} className="h-2 w-full accent-action-primary" />
        <p role="status" className="mt-2 text-sm text-text-secondary">
          {reading.currentName ? t("readingFile", { name: reading.name, count: reading.count, file: reading.currentName }) : t("reading", { name: reading.name, count: reading.count })}
        </p>
        <Button className="mt-2" disabled={cancelling}
          onClick={() => { setCancelling(true); abortRef.current?.abort(); }}>{cancelling ? t("cancelling") : t("cancelReading")}</Button>
      </div> : null}
      {error ? <p role="alert" className="text-sm text-text-danger">{error}</p> : null}
      {!locked && status ? <p role="status" className="text-sm text-text-secondary">{status}</p> : null}
    </div>
  );
}
