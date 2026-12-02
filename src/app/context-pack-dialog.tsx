"use client";

import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/primitives/button";
import { ModalDialog } from "@/components/ui/composed/modal-dialog";
import { RadioCard } from "@/components/ui/primitives/radio-card";
import { TextField } from "@/components/ui/primitives/text-field";
import { contextPackSlug, type ContextPack, type ContextPackSource } from "@/domain/context-pack";
import type { Item } from "@/domain/item";
import { formatFileSize } from "@/lib/format-file-size";
import { useFormatLocale, useTranslations, type Translations } from "@/i18n/use-translations";
import {
  contextPackFileName,
  contextPackFromSnapshot,
  readContextPackSnapshot,
  writeContextPackArchive,
  type ContextPackProgress,
  type ContextPackSnapshot,
} from "@/persistence/context-pack-archive";

export type ContextPackRequest = {
  itemIds: string[];
  defaultName: string;
  source: ContextPackSource;
  pinnedItemIds?: string[];
};

type T = Translations<"ContextPackDialog">;

/** "1 link, 2 notes": a short list in the interface locale. */
function formatList(parts: string[], locale: string | undefined): string {
  return new Intl.ListFormat(locale, { type: "unit", style: "short" }).format(parts);
}

function describeCounts(t: T, pack: ContextPack, locale: string | undefined): string {
  const counts = new Map<Item["type"], number>();
  for (const item of pack.manifest.items) counts.set(item.type, (counts.get(item.type) ?? 0) + 1);
  return formatList([...counts].map(([type, count]) => t(`typeCount.${type}`, { count })), locale);
}

function textBytes(pack: ContextPack): number {
  return pack.files.reduce((total, file) => total + ("text" in file ? new TextEncoder().encode(file.text).byteLength : 0), 0);
}

function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function progressLabel(t: T, progress: ContextPackProgress | null): string {
  if (progress?.phase === "extracting-text") return t("readingText", { completed: progress.completed ?? 0, total: progress.total ?? 0 });
  if (progress?.phase === "writing") return t("writingFiles", { completed: progress.completed ?? 0, total: progress.total ?? 0 });
  return t("readingItems");
}

const strong = (chunks: ReactNode) => <span className="font-medium text-text-primary">{chunks}</span>;

function PackSummary({ pack, includeFiles }: { pack: ContextPack; includeFiles: boolean }) {
  const t = useTranslations("ContextPackDialog");
  const items = pack.manifest.items;
  const locale = useFormatLocale();
  const gaps = items.filter((item) => item.missing.includes("visuals")).length;
  const largest = includeFiles
    ? items.flatMap((item) => item.files.map((file) => ({ title: item.title, bytes: file.bytes })))
      .filter((file) => file.bytes >= 10 * 1024 * 1024).sort((a, b) => b.bytes - a.bytes).slice(0, 2)
    : [];
  return <>
    <p>{items.length ? t.rich("summary", { count: items.length, types: describeCounts(t, pack, locale), b: strong }) : t.rich("summaryEmpty", { count: 0, b: strong })}</p>
    <p>{t("tokens", { count: pack.manifest.totals.estimatedTokens, tokens: pack.manifest.totals.estimatedTokens.toLocaleString(locale) })}</p>
    {gaps ? <p>{t("textGaps", { count: gaps })}</p> : null}
    {largest.length ? <p>{t("largest", { files: formatList(largest.map((file) => t("largestFile", { title: file.title, size: formatFileSize(file.bytes, locale) })), locale) })}</p> : null}
  </>;
}

function ExportDone({ snippet, copied, onCopy }: { snippet: string; copied: boolean; onCopy: () => void }) {
  const t = useTranslations("ContextPackDialog");
  return <>
    <p className="text-sm leading-relaxed text-text-secondary">
      {t.rich("doneHelp", { folder: "references/", agentsFile: "AGENTS.md", code: (chunks) => <code>{chunks}</code> })}
    </p>
    <div className="flex flex-col gap-2">
      <code className="block rounded-control-xs bg-bg-raised p-3 text-xs leading-relaxed wrap-anywhere">{snippet}</code>
      <Button className="self-start" onClick={onCopy}>{copied ? t("copied") : t("copyLine")}</Button>
    </div>
  </>;
}

/** Exports a set of items as an agent-ready Context Pack ZIP. Mount with a `key` per request. */
export function ContextPackDialog({ request, onClose }: { request: ContextPackRequest; onClose: () => void }) {
  const t = useTranslations("ContextPackDialog");
  const filesId = useId();
  const locale = useFormatLocale();
  const [snapshot, setSnapshot] = useState<ContextPackSnapshot | null>(null);
  const [exportedAt] = useState(() => Date.now());
  const [name, setName] = useState(request.defaultName);
  const [includeFiles, setIncludeFiles] = useState(true);
  const [phase, setPhase] = useState<"reading" | "ready" | "exporting" | "done" | "error">("reading");
  const [progress, setProgress] = useState<ContextPackProgress | null>(null);
  const [error, setError] = useState<"read" | "create" | null>(null);
  const [copied, setCopied] = useState(false);
  const [fileName, setFileName] = useState("");
  const abort = useRef<AbortController | null>(null);
  const deferredName = useDeferredValue(name);

  useEffect(() => {
    const controller = new AbortController();
    abort.current = controller;
    readContextPackSnapshot(request.itemIds, { pinnedItemIds: request.pinnedItemIds, signal: controller.signal, onProgress: setProgress })
      .then((result) => { setSnapshot(result); setPhase("ready"); })
      .catch(() => {
        if (controller.signal.aborted) return;
        setError("read");
        setPhase("error");
      });
    return () => controller.abort();
  }, [request]);

  const packName = deferredName.trim() || request.defaultName;
  const packs = useMemo(() => {
    if (!snapshot) return null;
    const options = { name: packName, source: request.source, exportedAt };
    return {
      withFiles: contextPackFromSnapshot(snapshot, { ...options, includeFiles: true }),
      textOnly: contextPackFromSnapshot(snapshot, { ...options, includeFiles: false }),
    };
  }, [snapshot, packName, request.source, exportedAt]);
  const pack = packs ? (includeFiles ? packs.withFiles : packs.textOnly) : null;
  const sizes = useMemo(() => packs ? {
    withFiles: packs.withFiles.manifest.totals.bytes + textBytes(packs.withFiles),
    textOnly: textBytes(packs.textOnly),
  } : null, [packs]);
  const busy = phase === "exporting";
  const slug = contextPackSlug(name.trim() || request.defaultName, "keepall-context-pack");
  const snippet = `Reference material exported from Keepall is in references/${slug}/. Start with its README.md.`;

  async function exportPack() {
    if (!pack || !snapshot || busy) return;
    const controller = new AbortController();
    abort.current = controller;
    setPhase("exporting");
    setError(null);
    try {
      const blob = await writeContextPackArchive(pack, snapshot, { signal: controller.signal, onProgress: setProgress });
      const name = contextPackFileName(pack);
      download(blob, name);
      setFileName(name);
      setPhase("done");
    } catch {
      if (controller.signal.aborted) { setPhase("ready"); return; }
      setError("create");
      setPhase("ready");
    }
  }

  async function copySnippet() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const footer = phase === "done"
    ? <Button variant="primary" onClick={onClose}>{t("done")}</Button>
    : <>
      <Button onClick={() => (busy ? abort.current?.abort() : onClose())}>{busy ? t("cancelExport") : t("cancel")}</Button>
      <Button variant="primary" disabled={phase !== "ready" || !pack?.manifest.items.length} onClick={() => void exportPack()}>
        {busy ? t("exporting") : t("exportPack")}
      </Button>
    </>;

  return <ModalDialog
    open
    onOpenChange={(open) => { if (!open) onClose(); }}
    busy={busy}
    title={phase === "done" ? t("readyTitle") : t("title")}
    description={phase === "done" ? t("downloaded", { fileName }) : t("description")}
    footer={footer}
  >
    {phase === "done" ? <ExportDone snippet={snippet} copied={copied} onCopy={() => void copySnippet()} /> : <>
      <TextField label={t("packName")} value={name} disabled={busy} onChange={(event) => setName(event.target.value)}
        hint={t("downloadsAs", { fileName: `${slug}.zip` })} maxLength={120} />
      <fieldset className="flex flex-col gap-2 border-0 p-0" disabled={busy || !packs} aria-describedby={`${filesId}-summary`}>
        <legend className="mb-2 text-sm font-medium text-text-primary">{t("files")}</legend>
        <RadioCard name={filesId} checked={includeFiles} onChange={() => setIncludeFiles(true)}>
          <span>
            <span className="font-medium">{t("includeFiles")}</span>
            <span className="mt-0.5 block text-xs text-text-secondary">
              {sizes ? t("includeFilesHintSize", { size: formatFileSize(sizes.withFiles, locale) }) : t("includeFilesHint")}
            </span>
          </span>
        </RadioCard>
        <RadioCard name={filesId} checked={!includeFiles} onChange={() => setIncludeFiles(false)}>
          <span>
            <span className="font-medium">{t("textOnly")}</span>
            <span className="mt-0.5 block text-xs text-text-secondary">
              {sizes ? t("textOnlyHintSize", { size: formatFileSize(sizes.textOnly, locale) }) : t("textOnlyHint")}
            </span>
          </span>
        </RadioCard>
      </fieldset>
      <div id={`${filesId}-summary`} className="flex flex-col gap-1 text-sm text-text-secondary" role="status" aria-live="polite">
        {pack ? <PackSummary pack={pack} includeFiles={includeFiles} /> : <p>{phase === "error" ? "" : progressLabel(t, progress)}</p>}
        {busy ? <p>{progressLabel(t, progress)}</p> : null}
      </div>
      {error ? <p role="alert" className="text-sm text-text-danger">{error === "read" ? t("readError") : t("createError")}</p> : null}
    </>}
  </ModalDialog>;
}
