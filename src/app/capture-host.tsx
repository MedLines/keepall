"use client";

import { useTranslations, type Translations } from "@/i18n/use-translations";
import { fileImportFailureMessage, useItemErrorMessage, type ItemError } from "./item-error-message";
import { captureStyles } from "./capture-styles";

import { DEFAULT_SHORTCUTS, shortcutMatches } from "@/domain/keyboard-shortcuts";
import { useAppShortcuts } from "./use-app-shortcuts";
import { ScrollTextarea } from "@/components/ui/primitives/scroll-textarea";

import { ScrollArea } from "@/components/ui/primitives/scroll-area";

import { type ClipboardEvent, type FormEvent, useEffect, useEffectEvent, useReducer, useRef, useState } from "react";
import {
  captureReducer,
  initialCaptureState,
  shouldBlockDialogDismiss,
} from "@/domain/capture";
import {
  captureOrgDrafts,
  rankCaptureOrganizations,
} from "@/domain/capture-org";
import { classifyCapture, resolveCapture, type CaptureOverride } from "@/domain/classify";
import {
  assertLocalImageBytes,
  assertLocalImageFile,
  ImageValidationError,
  isAllowedLocalImageMime,
  textFieldsFromAccompanyingText,
} from "@/domain/image";
import { LinkValidationError } from "@/domain/link";
import { NoteValidationError } from "@/domain/note";
import { decodeTextDocument, documentFormat, DocumentValidationError } from "@/domain/document";
import { createDocument } from "@/persistence/documents";
import { VideoValidationError } from "@/domain/video";
import { createVideo } from "@/persistence/videos";
import { prepareLocalVideo } from "./prepare-local-video";
import { applyItemOrg } from "@/persistence/apply-item-org";
import {
  clearCollectionOnItem,
  createNote,
  createImage,
  createOrReuseImage,
  createOrReuseLink,
  updateImage,
  updateLink,
  findImageByAssetPayloads,
  findLinkByNormalizedUrl,
  listItems,
  replaceItemTagsByNames,
} from "@/persistence/items";
import { listCollections } from "@/persistence/collections";
import { listTags } from "@/persistence/tags";
import { getLibraryPreferences } from "@/persistence/library-preferences";
import { CaptureOrgPanel } from "./capture-org-panel";
import {
  CaptureLinkConflictDialog,
  type CaptureLinkConflict,
  type CaptureLinkConflictChoice,
} from "./capture-link-conflict-dialog";
import { enrichLinkPreview } from "./enrich-link-preview";
import { ITEMS_CHANGED_EVENT } from "./items-events";
import { trackEvent } from "./product-analytics";
import { markSavedItems, openSaveSourceWindow } from "./save-source-hints";
import { saveFailureReason } from "@/domain/product-analytics";
import { consumeBulkImportIntent, getCaptureCollectionName, OPEN_CAPTURE_EVENT } from "./capture-events";
import type { OrgNameSuggestion } from "@/domain/capture-org";
import { readClipboardImageAndText } from "./read-clipboard-capture";
import {
  captureCollectionConflict,
  captureTagConflict,
} from "@/domain/link";
import type { CaptureOrgDrafts } from "@/domain/capture-org";
import { SideDrawer } from "@/components/ui/composed/side-drawer";
import { ConfirmDialog } from "@/components/ui/composed/confirm-dialog";
import { useDirtyDismissal } from "./use-dirty-dismissal";
import { useReloadWarning } from "./use-unsaved-changes-guard";
import { NoteContent } from "./note-content";
import { NoteEditorControls } from "./note-editor-controls";
import { CheckIcon, CloseIcon, UploadIcon, NoteIcon } from "@/components/ui/primitives/icons";
import { BulkFileImport } from "./bulk-file-import";
import { BookmarksImport } from "./bookmarks-import";
import { importFiles, type FileImportResult } from "@/persistence/file-import";
import { CaptureImageLayout } from "./capture-image-layout";
import { CaptureFileList } from "./capture-file-list";
import { CaptureTypeMenu } from "./capture-type-menu";
import { CAPTURE_FILE_ACCEPT, classifyCaptureFile } from "@/domain/capture-file";
import { ModalDialog } from "@/components/ui/composed/modal-dialog";
import { CaptureImportProgressDialog, type CaptureImportProgress } from "./capture-import-progress";
import { DocumentText } from "./document-content";
import { Button, iconButtonClassName } from "@/components/ui/primitives/button";


const CAPTURE_PREVIEW_CLASS = "flex min-h-0 max-h-36 shrink-0 flex-col rounded-input border border-border-control bg-bg-control";
const FILE_PREVIEW_CLASS = "flex min-h-0 shrink-0 flex-col rounded-input border border-border-control bg-bg-control";
/** Longest wait for a clipboard read before the drawer opens without a prefill. */
export const CLIPBOARD_READ_TIMEOUT_MS = 700;

/** Alt+K (Windows/Linux) and Option+K (macOS). Option is altKey; code stays KeyK even when Option remaps the character. */
export function isCaptureOpenShortcut(event: KeyboardEvent): boolean {
  return shortcutMatches(event, DEFAULT_SHORTCUTS.capture);
}

type ImageDraft = {
  bytes: Uint8Array;
  mimeType: string;
  previewUrl: string;
  file: File;
};

/** The drawer's text when a video took its place: the note it moved into, and the fields it came from. */
type MovedText = { note: string; input: string; override: CaptureOverride; linkNote: string };

/** Joins texts with a blank line between them, leaving out an empty one and one that is already there as its own block. */
function joinTexts(...texts: string[]): string {
  return texts.reduce((joined, text) => {
    if (!text.trim() || `\n\n${joined.trim()}\n\n`.includes(`\n\n${text.trim()}\n\n`)) return joined;
    return joined ? `${joined}\n\n${text}` : text;
  }, "");
}

function revokeImageDraftPreviews(drafts: ImageDraft[]): void {
  for (const draft of drafts) {
    URL.revokeObjectURL(draft.previewUrl);
  }
}

function imageSelectionError(t: Translations<"Capture">, itemError: (error: ItemError) => string, error: unknown, file: File | null): string {
  if (file && !isAllowedLocalImageMime(file.type)) {
    return file.type.startsWith("video/") ? t("videoNotAllowed") : t("typeNotAllowed");
  }
  return error instanceof ImageValidationError
    ? itemError(error)
    : t("imageReadFailed");
}

async function applyCaptureOrg(
  itemId: string,
  org: CaptureOrgDrafts,
  choices: {
    collectionChoice: "keep" | "move" | null;
    tagChoice: "keep" | "replace" | "merge";
  },
): Promise<void> {
  const { collectionChoice, tagChoice } = choices;

  if (tagChoice === "replace") {
    await replaceItemTagsByNames(itemId, org.tagNames);
  } else if (tagChoice === "merge" && org.tagNames.length > 0) {
    await applyItemOrg(itemId, {
      tagNames: org.tagNames,
      collectionName: null,
    });
  }

  if (collectionChoice === "keep") {
    return;
  }

  if (collectionChoice === "move" && !org.collectionName) {
    await clearCollectionOnItem(itemId);
    return;
  }

  if (org.collectionName) {
    await applyItemOrg(itemId, {
      tagNames: [],
      collectionName: org.collectionName,
    });
  }
}

export function CaptureHost() {
  const t = useTranslations("Capture");
  const itemError = useItemErrorMessage();
  const tItemErrors = useTranslations("ItemErrors");
  const common = useTranslations("Common");
  const [state, dispatch] = useReducer(captureReducer, initialCaptureState);
  const [imageDrafts, setImageDrafts] = useState<ImageDraft[]>([]);
  const [videoDraft, setVideoDraft] = useState<{ file: File; poster: Blob | null; movedText: MovedText } | null>(null);
  const [videoPreparing, setVideoPreparing] = useState(false);
  const [documentDraft, setDocumentDraft] = useState<{ fileName: string; bytes: Uint8Array; text: string } | null>(null);
  const [documentReading, setDocumentReading] = useState(false);
  const documentReadGenerationRef = useRef(0);
  const documentReadInFlightRef = useRef(false);
  const [folderImportBusy, setFolderImportBusy] = useState(false);
  const [bookmarksImportBusy, setBookmarksImportBusy] = useState(false);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [bulkImagesPreparing, setBulkImagesPreparing] = useState(false);
  const clipboardReadGenerationRef = useRef(0);
  const imageDraftsRef = useRef<ImageDraft[]>([]);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const imageUploadErrorRef = useRef<string | null>(null);
  const imageUploadInFlightRef = useRef(false);
  const [imageUpload, setImageUpload] = useState<{
    completed: number;
    total: number;
    fileName?: string;
  } | null>(null);
  const imageReadGenerationRef = useRef(0);
  const videoPreparationGenerationRef = useRef(0);
  const [draftTagNames, setDraftTagNames] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [draftCollectionName, setDraftCollectionName] = useState<string | null>(
    null,
  );
  const [collectionInput, setCollectionInput] = useState("");
  const [tagSuggestions, setTagSuggestions] = useState<OrgNameSuggestion[]>([]);
  const [collectionSuggestions, setCollectionSuggestions] = useState<
    OrgNameSuggestion[]
  >([]);
  const [savedItemId, setSavedItemId] = useState<string | null>(null);
  const [linkConflict, setLinkConflict] = useState<CaptureLinkConflict | null>(
    null,
  );
  const [captureSide, setCaptureSide] = useState<"left" | "right">("right");
  const [noteFormat, setNoteFormat] = useState<"plain" | "markdown">("plain");
  const [previewKind, setPreviewKind] = useState<"link" | "note" | "image" | "video" | null>(null);
  const [linkNoteDraft, setLinkNoteDraft] = useState("");
  /** A note typed for a link keeps its field when the link is replaced or gets images, even while it is emptied to retype it. */
  const [linkNoteOpen, setLinkNoteOpen] = useState(false);
  const [videoNoteDraft, setVideoNoteDraft] = useState("");
  const [baseline, setBaseline] = useState<{ input: string; images: string[]; collection: string | null } | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const previousStatusRef = useRef(state.status);
  const clipboardTextUntouchedRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileDrafts, setFileDrafts] = useState<File[] | null>(null);
  const [imageLayoutRequired, setImageLayoutRequired] = useState(false);
  const [imageLayout, setImageLayout] = useState<"gallery" | "separate" | null>(null);
  const [fileResults, setFileResults] = useState<FileImportResult[]>([]);
  const [fileProgress, setFileProgress] = useState<CaptureImportProgress | null>(null);
  const importAbortRef = useRef<AbortController | null>(null);
  const [importCancelling, setImportCancelling] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [fileQuotaWarning, setFileQuotaWarning] = useState<string | null>(null);
  const [importSavedCount, setImportSavedCount] = useState(0);
  const saveInFlightRef = useRef(false);
  const savedItemIdRef = useRef<string | null>(null);
  const defaultCollectionNameRef = useRef<string | null>(null);
  const isActive = state.status !== "idle";
  const hasFileBatch = fileDrafts !== null;
  const classified = classifyCapture(state.input).type;
  const kind = documentDraft ? "note" : state.override ?? classified;
  const savingImage = imageDrafts.length > 0;
  const linkNoteShown = !videoDraft && !hasFileBatch &&
    (savingImage ? linkNoteOpen && (!imageLayoutRequired || imageLayout === "gallery") : kind === "link" || linkNoteOpen);
  const imageControlsShown = savingImage && (imageLayoutRequired || documentDraft !== null || textFieldsFromAccompanyingText(state.input).caption !== "");
  // The controls above a caption or note set the format and preview of the link's note under it too.
  const linkNoteControls = imageControlsShown ? "image" : !savingImage && kind === "note" ? "note" : "link";
  const linkNotePreviewed = previewKind === linkNoteControls;
  const bulkImportLocked =
    state.status === "saving" ||
    savedItemId !== null ||
    // Only the clipboard's image is prepared while reading, and the person's own input replaces it.
    imageUpload !== null && state.status !== "reading" ||
    videoPreparing || documentReading || folderImportBusy || bookmarksImportBusy || fileResults.length > 0;
  const composeLocked = bulkImportLocked;
  const saved = state.status === "saved";
  const batchSavedSome = fileResults.some((result) => result.status === "saved");
  const orgLocked = state.status === "saving" || documentReading || folderImportBusy || bookmarksImportBusy || batchSavedSome;
  const dismissLocked = shouldBlockDialogDismiss(state.status) || folderImportBusy || bookmarksImportBusy || bulkImagesPreparing;

  function dismiss() {
    resetSession();
    dispatch({ type: "dismiss" });
  }
  const hasContent = Boolean(state.input.trim() || linkNoteDraft.trim() || videoNoteDraft.trim() || imageDrafts.length || videoDraft || documentDraft || hasFileBatch);
  const dirty = hasContent && baseline !== null && (
    state.input !== baseline.input || state.override !== null ||
    linkNoteDraft !== "" || videoNoteDraft !== "" || noteFormat !== "plain" ||
    tagInput !== "" || collectionInput !== "" || draftTagNames.length > 0 ||
    draftCollectionName !== baseline.collection || videoDraft !== null || documentDraft !== null || hasFileBatch ||
    JSON.stringify(imageDrafts.map((draft) => draft.previewUrl)) !== JSON.stringify(baseline.images)
  );
  const clipboardFilled = baseline !== null && (baseline.input !== "" || baseline.images.length > 0) && state.input === baseline.input;
  const dismissal = useDirtyDismissal(dirty && state.status !== "saved", dismiss, dismissLocked);
  // Clipboard content nobody changed isn't dirty, but a reload would still cut its save short.
  useReloadWarning(state.status === "saving");

  function establishBaseline(input: string, images: string[] = []) {
    setBaseline({ input, images, collection: defaultCollectionNameRef.current });
  }

  /** `trigger` says how the dialog was opened, for the capture_opened analytics event. */
  function openCapture(trigger: "shortcut" | "button" | "bulk_import" | "extension_bulk_import") {
      if (state.status === "reading" || state.status === "open" || state.status === "saving") return;
      // Opened again before the last save's drawer closed by itself, which would have cleared it.
      if (state.status === "saved") resetSession();
      trackEvent("capture_opened", { trigger });
      defaultCollectionNameRef.current = getCaptureCollectionName();
      savedItemIdRef.current = null;
      setSavedItemId(null);
      setLinkConflict(null);
      setDraftTagNames([]);
      setTagInput("");
      setDraftCollectionName(defaultCollectionNameRef.current);
      setCollectionInput("");
      setCaptureSide(
        document.documentElement.dir === "rtl" ? "left" : "right",
      );
      dispatch({ type: "open" });
  }

  useAppShortcuts({ capture: () => openCapture("shortcut") });

  function stopClipboardRead() {
    clipboardReadGenerationRef.current += 1;
    imageReadGenerationRef.current += 1;
    imageUploadInFlightRef.current = false;
    setImageUpload(null);
    clipboardTextUntouchedRef.current = false;
    establishBaseline("");
    dispatch({ type: "clipboardUnavailable" });
  }

  /** The drawer can be used while the clipboard is read. The person's first input ends the read, so nothing they enter is lost or mixed with it. */
  function startComposing(): typeof state.status {
    if (state.status !== "reading") return state.status;
    stopClipboardRead();
    return "open";
  }

  function openBulkImport() {
    if (bulkImportLocked) return;
    // Opened by the same event, the drawer isn't reading yet in this render.
    if (state.status !== "open" && state.status !== "failed") stopClipboardRead();
    setBulkImportOpen(true);
  }

  const onOpenCapture = useEffectEvent((event: Event) => {
    const bulkImport = (event as CustomEvent<{ bulkImport?: boolean }>).detail?.bulkImport === true;
    openCapture(bulkImport ? "bulk_import" : "button");
    if (bulkImport) openBulkImport();
  });
  const onBulkImportIntent = useEffectEvent(() => {
    if (bulkImportLocked || !consumeBulkImportIntent()) return;
    openCapture("extension_bulk_import");
    openBulkImport();
  });
  useEffect(() => {
    window.addEventListener(OPEN_CAPTURE_EVENT, onOpenCapture);
    window.addEventListener("hashchange", onBulkImportIntent);
    return () => {
      window.removeEventListener(OPEN_CAPTURE_EVENT, onOpenCapture);
      window.removeEventListener("hashchange", onBulkImportIntent);
    };
  }, []);

  useEffect(() => {
    if (bulkImportLocked) return;
    const timer = window.setTimeout(() => onBulkImportIntent(), 0);
    return () => window.clearTimeout(timer);
  }, [bulkImportLocked]);

  const receiveClipboard = useEffectEvent(({ image, text }: Awaited<ReturnType<typeof readClipboardImageAndText>>) => {
    clipboardTextUntouchedRef.current = Boolean(text);
    if (image) { void setDraftFromBlob(image, text, "reading"); return; }
    establishBaseline(text);
    dispatch({ type: "clipboard", text });
  });

  useEffect(() => {
    if (state.status !== "reading") {
      return;
    }

    let cancelled = false;
    let timeout: number | undefined;
    const generation = clipboardReadGenerationRef.current;
    // navigator.clipboard.read can wait indefinitely for focus or a permission
    // prompt. Skip it without focus and give up after a short wait; a late
    // result is ignored.
    const read = document.hasFocus()
      ? readClipboardImageAndText()
      : Promise.reject(new Error("Document is not focused"));
    const timedOut = new Promise<never>((_, reject) => {
      timeout = window.setTimeout(() => reject(new Error("Clipboard read timed out")), CLIPBOARD_READ_TIMEOUT_MS);
    });

    void Promise.race([read, timedOut])
      .finally(() => window.clearTimeout(timeout))
      .then(clipboard => {
        if (cancelled || generation !== clipboardReadGenerationRef.current) {
          return;
        }
        receiveClipboard(clipboard);
      })
      .catch(() => {
        if (!cancelled && generation === clipboardReadGenerationRef.current) {
          establishBaseline("");
          dispatch({ type: "clipboardUnavailable" });
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [state.status]);

  useEffect(() => {
    const wasReading = previousStatusRef.current === "reading";
    previousStatusRef.current = state.status;
    if (state.status !== "open" && state.status !== "failed") return;
    // The person may have moved on to another field, such as tags, before the clipboard answered.
    const dialog = inputRef.current?.closest('[role="dialog"]');
    if (wasReading && document.activeElement !== dialog && dialog?.contains(document.activeElement)) return;
    inputRef.current?.focus();
  }, [state.status]);

  useEffect(() => {
    if (state.status !== "saved") {
      return;
    }

    const timer = window.setTimeout(() => {
      resetSession();
      dispatch({ type: "dismiss" });
    }, 800);

    return () => window.clearTimeout(timer);
  }, [state.status]);

  useEffect(() => {
    imageDraftsRef.current = imageDrafts;
  }, [imageDrafts]);

  useEffect(() => {
    return () => {
      revokeImageDraftPreviews(imageDraftsRef.current);
      videoPreparationGenerationRef.current += 1;
      documentReadGenerationRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (!isActive) {
      return;
    }

    let cancelled = false;

    void Promise.all([
      listTags(),
      listCollections(),
      listItems(),
      getLibraryPreferences(),
    ])
      .then(([tags, collections, items, preferences]) => {
        if (cancelled) {
          return;
        }
        setTagSuggestions(
          rankCaptureOrganizations(tags, items, "tag").map((tag) => ({
            id: tag.id,
            name: tag.name,
          })),
        );
        setCollectionSuggestions(
          rankCaptureOrganizations(
            collections,
            items,
            "collection",
            preferences.pinnedCollectionIds,
          ).map((collection) => ({
            id: collection.id,
            name: collection.name,
          })),
        );
      })
      .catch(() => {
        /* typeahead stays empty; save still works */
      });

    return () => {
      cancelled = true;
    };
  }, [isActive]);

  function rememberSavedItem(itemId: string) {
    markSavedItems([itemId], "app");
    savedItemIdRef.current = itemId;
    setSavedItemId(itemId);
  }

  function resetSession() {
    importAbortRef.current?.abort();
    importAbortRef.current = null;
    setImportCancelling(false);
    setImportNotice(null);
    clipboardTextUntouchedRef.current = false;
    setBulkImportOpen(false);
    setBulkImagesPreparing(false);
    clipboardReadGenerationRef.current += 1;
    setFileDrafts(null);
    setImportSavedCount(0);
    setImageLayoutRequired(false);
    setImageLayout(null);
    setFileResults([]);
    setFileProgress(null);
    setFileQuotaWarning(null);
    setBaseline(null);
    savedItemIdRef.current = null;
    setSavedItemId(null);
    setLinkConflict(null);
    setDraftTagNames([]);
    setTagInput("");
    setDraftCollectionName(null);
    setCollectionInput("");
    imageReadGenerationRef.current += 1;
    videoPreparationGenerationRef.current += 1;
    documentReadGenerationRef.current += 1;
    documentReadInFlightRef.current = false;
    setDocumentDraft(null);
    setDocumentReading(false);
    imageUploadInFlightRef.current = false;
    imageUploadErrorRef.current = null;
    setImageUpload(null);
    setImageUploadError(null);
    setNoteFormat("plain");
    setPreviewKind(null);
    setLinkNoteDraft("");
    setLinkNoteOpen(false);
    setVideoNoteDraft("");
    clearImageDrafts();
    setVideoDraft(null);
    setVideoPreparing(false);
  }

  /** The main field's text, unless it is clipboard text nobody used. Typing a note for a clipboard link uses it. */
  function typedInput() {
    return clipboardTextUntouchedRef.current && !linkNoteDraft.trim() ? "" : state.input;
  }

  function changeInput(text: string) {
    startComposing();
    clipboardTextUntouchedRef.current = false;
    if (!linkNoteDraft.trim()) setLinkNoteOpen(false);
    dispatch({ type: "input", text });
  }

  /** What the text saves as. A note typed for a link that is no longer one is part of the note, or all of it. */
  function resolveText(): ReturnType<typeof resolveCapture> {
    const linkNote = linkNoteDraft.trim();
    if (!state.input.trim() && linkNote) return { ok: true, classification: { type: "note", content: linkNote } };
    const resolved = resolveCapture(state.input, state.override);
    if (!resolved.ok || resolved.classification.type === "link" || !linkNote) return resolved;
    return { ok: true, classification: { type: "note", content: `${resolved.classification.content}\n\n${linkNote}` } };
  }

  function dispatchDraftText(
    accompanyingText: string,
    status: typeof state.status,
  ) {
    const fields = textFieldsFromAccompanyingText(accompanyingText);
    const text = documentDraft ? accompanyingText : fields.sourceUrl || fields.caption || accompanyingText;
    if (status === "reading") {
      dispatch({ type: "clipboard", text });
    } else if (status === "open" || status === "failed") {
      dispatch({ type: "input", text });
    }
  }

  async function setDraftFromFiles(
    files: File[],
    accompanyingText: string,
    status: typeof state.status,
  ) {
    if (files.length === 0 || imageUploadInFlightRef.current || videoDraft) {
      return;
    }

    const generation = imageReadGenerationRef.current;
    let currentFile: File | null = null;
    imageUploadInFlightRef.current = true;
    imageUploadErrorRef.current = null;
    setImageUploadError(null);
    setImageUpload({ completed: 0, total: files.length });
    try {
      const prepared: { file: File; bytes: Uint8Array; mimeType: string }[] = [];
      for (const [index, file] of files.entries()) {
        currentFile = file;
        setImageUpload({ completed: index, total: files.length, fileName: file.name });
        assertLocalImageFile(file);
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (generation !== imageReadGenerationRef.current) return;
        const mimeType = assertLocalImageBytes(bytes, file.type);
        prepared.push({ file, bytes, mimeType });
        setImageUpload({ completed: index + 1, total: files.length, fileName: file.name });
      }

      const drafts: ImageDraft[] = [];
      try {
        for (const { file, bytes, mimeType } of prepared) {
          drafts.push({ file, bytes, mimeType, previewUrl: URL.createObjectURL(file) });
        }
      } catch (caught) {
        revokeImageDraftPreviews(drafts);
        throw caught;
      }
      if (generation !== imageReadGenerationRef.current) {
        revokeImageDraftPreviews(drafts);
        return;
      }
      setImageDrafts((previous) => [...previous, ...drafts]);
      setLinkNoteOpen(linkNoteDraft.trim() !== "");
      if (status === "reading") {
        const fields = textFieldsFromAccompanyingText(accompanyingText);
        establishBaseline(fields.sourceUrl || fields.caption || accompanyingText, drafts.map((draft) => draft.previewUrl));
      }
      dispatchDraftText(accompanyingText, status);
      return true;
    } catch (caught) {
      if (generation !== imageReadGenerationRef.current) return;
      const message = imageSelectionError(t, itemError, caught, currentFile);
      imageUploadErrorRef.current = message;
      setImageUploadError(message);
      if (status === "reading") {
        establishBaseline("");
        dispatch({ type: "clipboardUnavailable" });
      }
    } finally {
      if (generation === imageReadGenerationRef.current) {
        imageUploadInFlightRef.current = false;
        setImageUpload(null);
      }
    }
  }

  async function setDraftFromBlob(
    blob: Blob,
    accompanyingText: string,
    status: typeof state.status,
  ) {
    await setDraftFromFiles(
      [new File([blob], "clipboard-image", { type: blob.type })],
      accompanyingText,
      status,
    );
  }

  function clearImageDrafts() {
    setImageLayoutRequired(false);
    setImageLayout(null);
    setImageDrafts((previous) => {
      revokeImageDraftPreviews(previous);
      return [];
    });
  }

  function removeImageDraft(draft: ImageDraft) {
    URL.revokeObjectURL(draft.previewUrl);
    setImageDrafts((previous) => previous.filter((entry) => entry !== draft));
    setPreviewKind(null);
    if (imageDrafts.length <= 2) { setImageLayoutRequired(false); setImageLayout(null); }
  }

  async function onPickFiles(files: FileList | File[] | undefined) {
    if (!files || files.length === 0 || composeLocked || documentReadInFlightRef.current) {
      return;
    }
    await stageFiles(Array.from(files));
  }

  async function stageFiles(files: File[], bulk = false) {
    const selected = files.map((file) => {
      const { kind, mimeType } = classifyCaptureFile(file);
      return (kind === "image" || kind === "video") && file.type !== mimeType
        ? new File([file], file.name, { type: mimeType }) : file;
    });
    if (!selected.length) return;
    const status = startComposing();
    setImportNotice(null);
    if (selected.every((file) => classifyCaptureFile(file).kind === "image") && !videoDraft && !hasFileBatch) {
      const generation = imageReadGenerationRef.current;
      if (bulk) setBulkImagesPreparing(true);
      let added;
      try { added = await setDraftFromFiles(selected, state.input, status); }
      finally { if (bulk && generation === imageReadGenerationRef.current) setBulkImagesPreparing(false); }
      if (added && (selected.length > 1 || imageDrafts.length > 0)) {
        if (!imageLayoutRequired) setImageLayout(null);
        setImageLayoutRequired(true);
      }
    } else if (!bulk && selected.length === 1 && classifyCaptureFile(selected[0]).kind === "document" && !/\.pdf$/i.test(selected[0].name) && !videoDraft && !hasFileBatch) {
      await addTextFile(selected[0]);
    } else if (!bulk && selected.length === 1 && classifyCaptureFile(selected[0]).kind === "video" && !savingImage && !videoDraft && !hasFileBatch) {
      await onPickVideo(selected[0]);
    } else {
      setFileDrafts((previous) => [...(previous ?? []), ...selected]);
      setFileResults([]);
    }
  }

  async function addTextFile(file: File) {
    const generation = ++documentReadGenerationRef.current;
    documentReadInFlightRef.current = true;
    setDocumentReading(true);
    try {
      const format = documentFormat(file.name, file.size);
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (generation !== documentReadGenerationRef.current) return;
      documentFormat(file.name, bytes.byteLength);
      const text = decodeTextDocument(bytes);
      const existingText = clipboardTextUntouchedRef.current ? "" : state.input;
      const combined = [existingText, linkNoteDraft, text].filter((part) => part.length > 0).join("\n\n");
      setDocumentDraft(documentDraft ?? { fileName: file.name, bytes, text });
      clipboardTextUntouchedRef.current = false;
      setNoteFormat(noteFormat === "markdown" || format === "markdown" ? "markdown" : "plain");
      setPreviewKind(null);
      setLinkNoteDraft("");
      setLinkNoteOpen(false);
      dispatch({ type: "input", text: combined });
    } catch (error) {
      if (generation === documentReadGenerationRef.current) {
        dispatch({ type: "failed", message: error instanceof DocumentValidationError ? itemError(error) : t("fileReadFailed") });
      }
    } finally {
      if (generation === documentReadGenerationRef.current) {
        documentReadInFlightRef.current = false;
        setDocumentReading(false);
      }
    }
  }

  async function onPickVideo(file: File | undefined) {
    if (!file || imageDrafts.length > 0 || videoDraft || imageUploadInFlightRef.current) return;
    const generation = ++videoPreparationGenerationRef.current;
    setVideoPreparing(true);
    try {
      const poster = await prepareLocalVideo(file);
      if (generation !== videoPreparationGenerationRef.current) return;
      const input = typedInput();
      const note = joinTexts(input, linkNoteDraft);
      setVideoDraft({ file, poster, movedText: { note, input, override: state.override, linkNote: linkNoteDraft } });
      setVideoNoteDraft(note);
      setLinkNoteDraft("");
      setLinkNoteOpen(false);
      dispatch({ type: "input", text: "" });
    } catch (error) {
      if (generation !== videoPreparationGenerationRef.current) return;
      dispatch({ type: "failed", message: error instanceof VideoValidationError ? itemError(error) : t("videoAddFailed") });
    } finally {
      if (generation === videoPreparationGenerationRef.current) {
        setVideoPreparing(false);
      }
    }
  }

  /** Puts the text back where it was typed, or all of it in the main field if it was changed since. */
  function removeVideo() {
    if (!videoDraft) return;
    const { movedText } = videoDraft;
    const unchanged = videoNoteDraft === movedText.note && !state.input.trim() && movedText.input !== "";
    clipboardTextUntouchedRef.current = false;
    dispatch({ type: "input", text: unchanged ? movedText.input : joinTexts(state.input, videoNoteDraft) });
    if (unchanged) {
      dispatch({ type: "override", kind: movedText.override });
      setLinkNoteDraft(movedText.linkNote);
      setLinkNoteOpen(movedText.linkNote.trim() !== "");
    }
    setVideoNoteDraft("");
    setVideoDraft(null);
  }

  async function onPaste(event: ClipboardEvent<HTMLFormElement>) {
    if (composeLocked) {
      return;
    }

    const items = event.clipboardData?.items;
    if (!items) {
      return;
    }

    for (const item of items) {
      if (!item.type.startsWith("image/")) {
        continue;
      }
      const file = item.getAsFile();
      if (!file) {
        continue;
      }
      event.preventDefault();
      if (videoDraft) return;
      await setDraftFromBlob(file, state.input, startComposing());
      return;
    }
  }

  async function saveSeparateFiles(files: File[], org: CaptureOrgDrafts) {
    if (saveInFlightRef.current) return;
    saveInFlightRef.current = true;
    const controller = new AbortController();
    importAbortRef.current = controller;
    setImportCancelling(false);
    setImportNotice(null);
    dispatch({ type: "save" });
    const previous = fileResults;
    const indexes = files.map((_, index) => index).filter((index) => previous[index]?.status !== "saved");
    const pending = indexes.map((index) => files[index]);
    const completed = [...previous];
    let savedCount = 0;
    let failedCount = 0;
    setFileProgress({ stage: "reading", done: 0, total: pending.length, fileName: pending[0]?.name, saved: 0, failed: 0 });
    const closeSourceWindow = openSaveSourceWindow("import");
    try {
      const summary = await importFiles(pending, {
        prepareVideo: prepareLocalVideo, collectionName: org.collectionName ?? undefined, tagNames: org.tagNames,
        signal: controller.signal,
        onStage: (stage, fileName) => setFileProgress({ stage, fileName, done: savedCount + failedCount, total: pending.length, saved: savedCount, failed: failedCount }),
        onProgress: (done, result) => {
          completed[indexes[done - 1]] = result;
          if (result.status === "saved") savedCount += 1;
          else if (result.status === "failed") failedCount += 1;
          setFileProgress({ stage: "saving", fileName: result.fileName, done, total: pending.length, saved: savedCount, failed: failedCount });
          if (done % 8 === 0 || done === pending.length) setFileResults([...completed]);
        },
      });
      summary.results.forEach((result, index) => { completed[indexes[index]] = result; });
      const results = summary.cancelled ? files.map((file, index): FileImportResult => completed[index] ?? { fileName: file.name, status: "cancelled" }) : completed;
      setFileResults(results);
      const saved = results.filter((result) => result.status === "saved").length;
      const failed = results.filter((result) => result.status === "failed").length;
      trackEvent("import_completed", { kind: "files", added: saved, failed, cancelled: Boolean(summary.cancelled) });
      if (saved) window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
      if (summary.cancelled) {
        setImportNotice(t("importCancelledSummary", { saved, failed, remaining: results.filter(result => result.status === "cancelled").length }));
        dispatch({ type: "batchSaved" });
      } else if (failed) dispatch({ type: "failed", message: t("savedFailedSummary", { saved, failed }) });
      else {
        const keepDraft = draftOutlivesBatch();
        setFileDrafts(null);
        setFileResults([]);
        setFileQuotaWarning(null);
        if (!hasFileBatch) clearImageDrafts();
        if (keepDraft) { setImportSavedCount(saved); dispatch({ type: "batchSaved" }); }
        else dispatch({ type: "saved" });
      }
    } catch {
      trackEvent("import_completed", { kind: "files", added: savedCount, failed: failedCount, stopped: true });
      if (completed.some((result) => result?.status === "saved")) window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
      setFileResults(files.map((file, index) => completed[index] ?? { fileName: file.name, status: "failed", error: t("importStoppedFile") }));
      dispatch({ type: "failed", message: t("importStopped") });
    } finally { closeSourceWindow(); saveInFlightRef.current = false; importAbortRef.current = null; setImportCancelling(false); setFileProgress(null); }
  }

  /** Whether something is left to save besides the batch. Images are left only when files are the batch. */
  function draftOutlivesBatch() {
    return Boolean(imageDrafts.length && hasFileBatch || videoDraft || documentDraft || linkNoteDraft.trim() || typedInput().trim());
  }

  /** Closes the drawer after a batch that saved some files, unless there is a draft to go back to. */
  function finishBatch() {
    if (!draftOutlivesBatch()) { dismiss(); return; }
    if (!hasFileBatch) clearImageDrafts();
    setFileDrafts(null);
    setFileResults([]);
    setFileQuotaWarning(null);
    setImportNotice(null);
    setImportSavedCount(fileResults.filter((result) => result.status === "saved").length);
    // Clears the batch's error. An input change also resets the chosen type, so it is chosen again.
    dispatch({ type: "input", text: state.input });
    dispatch({ type: "override", kind: state.override });
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function cancelCaptureImport() {
    if (bulkImagesPreparing) {
      imageReadGenerationRef.current += 1;
      imageUploadInFlightRef.current = false;
      setImageUpload(null);
      setBulkImagesPreparing(false);
      setImportNotice(t("imageSelectionCancelled"));
      return;
    }
    if (!importAbortRef.current || importAbortRef.current.signal.aborted) return;
    setImportCancelling(true);
    importAbortRef.current.abort();
  }

  async function persistCapture(options?: {
    conflictChoice?: CaptureLinkConflictChoice;
  }) {
    if (
      saveInFlightRef.current ||
      folderImportBusy ||
      bookmarksImportBusy ||
      videoPreparing ||
      documentReadInFlightRef.current ||
      imageUploadInFlightRef.current ||
      imageUploadErrorRef.current
    ) {
      return;
    }

    const org = captureOrgDrafts(
      [...draftTagNames, tagInput],
      draftCollectionName ?? collectionInput,
    );
    if (imageLayoutRequired && !hasFileBatch && !imageLayout) return;
    if (hasFileBatch || imageLayoutRequired && imageLayout === "separate") {
      await saveSeparateFiles(fileDrafts ?? imageDrafts.map((draft) => draft.file), org);
      return;
    }
    const atomicGallery = savingImage && imageLayoutRequired && imageLayout === "gallery";
    const conflictChoice = options?.conflictChoice ?? null;

    let collectionChoice: "keep" | "move" | null = null;
    let tagChoice: "keep" | "replace" | "merge" = "merge";

    async function resolveExistingOrgConflict(existing: {
      id: string;
      tagIds: string[];
      collectionIds: string[];
    }): Promise<boolean> {
      const [collections, tags] = await Promise.all([
        listCollections(),
        listTags(),
      ]);
      const existingCollectionId = existing.collectionIds[0] ?? null;
      const existingCollectionName = existingCollectionId
        ? (collections.find((entry) => entry.id === existingCollectionId)
            ?.name ?? null)
        : null;
      const existingTagNames = existing.tagIds
        .map((id) => tags.find((tag) => tag.id === id)?.name)
        .filter((name): name is string => Boolean(name));

      const askCollection = captureCollectionConflict(
        existingCollectionName,
        org.collectionName,
      );
      const askTags = captureTagConflict(existingTagNames, org.tagNames);

      if ((askCollection || askTags) && !conflictChoice) {
        setLinkConflict({
          itemId: existing.id,
          existingCollectionName,
          nextCollectionName: org.collectionName,
          existingTagNames,
          nextTagNames: org.tagNames,
          askCollection,
          askTags,
        });
        return false;
      }

      if (conflictChoice) {
        collectionChoice = askCollection
          ? conflictChoice.collectionChoice
          : null;
        tagChoice = askTags ? conflictChoice.tagChoice : "merge";
      }
      return true;
    }

    try {
      if (!savedItemIdRef.current && imageDrafts.length > 0 && !documentDraft && !atomicGallery) {
        const existing = await findImageByAssetPayloads(
          imageDrafts.map((draft) => ({
            bytes: draft.bytes,
            mimeType: draft.mimeType,
          })),
        );
        if (existing) {
          const ok = await resolveExistingOrgConflict(existing);
          if (!ok) {
            return;
          }
        }
      } else if (!savedItemIdRef.current && imageDrafts.length === 0 && !videoDraft && !documentDraft) {
        const resolved = resolveText();
        if (!resolved.ok) {
          dispatch({ type: "failed", message: resolved.error });
          return;
        }

        if (resolved.classification.type === "link") {
          const existing = await findLinkByNormalizedUrl(
            resolved.classification.url,
          );
          if (existing) {
            if (linkNoteDraft.trim() && existing.noteContent?.trim() && existing.noteContent.trim() !== linkNoteDraft.trim()) {
              dispatch({ type: "failed", message: t("linkHasNote") });
              return;
            }
            const ok = await resolveExistingOrgConflict(existing);
            if (!ok) {
              return;
            }
          }
        }
      }
    } catch (caught) {
      dispatch({
        type: "failed",
        message: caught instanceof ImageValidationError
          ? itemError(caught)
          : t("checkExistingFailed"),
      });
      return;
    }

    if (captureReducer(state, { type: "save" }).status !== "saving") {
      return;
    }

    saveInFlightRef.current = true;
    dispatch({ type: "save" });
    setLinkConflict(null);
    const galleryController = atomicGallery ? new AbortController() : null;
    if (galleryController) { importAbortRef.current = galleryController; setImportCancelling(false); setImportNotice(null); }

    try {
      let itemId = savedItemIdRef.current;

      if (!itemId) {
        if (videoDraft) {
          const video = await createVideo(videoDraft.file, videoDraft.poster, state.input, { content: videoNoteDraft, format: noteFormat });
          itemId = video.id;
        } else if (imageDrafts.length > 0) {
          const fields = documentDraft ? { sourceUrl: "", caption: state.input } : textFieldsFromAccompanyingText(state.input);
          const caption = joinTexts(fields.caption, linkNoteDraft);
          const input = {
            ...(documentDraft ? { sourceFileName: documentDraft.fileName } : {}),
            assets: imageDrafts.map((draft) => ({
              bytes: draft.bytes,
              mimeType: draft.mimeType,
            })),
            sourceUrl: fields.sourceUrl || undefined,
            caption: caption || undefined,
            ...(caption && noteFormat === "markdown" ? { captionFormat: "markdown" as const } : {}),
          };
          // A file's text belongs to this item, even if its images were saved before.
          if (atomicGallery || documentDraft) {
            const image = await createImage(atomicGallery ? { ...input, collectionName: org.collectionName ?? undefined, tagNames: org.tagNames, signal: galleryController!.signal } : input);
            itemId = image.id;
          } else {
            const { image, created } = await createOrReuseImage(input);
            itemId = image.id;
            // An image saved before keeps what it has, and gains the text typed for it here.
            if (!created && (typedInput().trim() || linkNoteDraft.trim())) {
              const otherSource = image.sourceUrl && image.sourceUrl !== fields.sourceUrl ? fields.sourceUrl : "";
              await updateImage(image.id, {
                sourceUrl: image.sourceUrl || fields.sourceUrl,
                caption: joinTexts(image.caption, otherSource, fields.caption, linkNoteDraft),
                ...(image.caption || !caption ? {} : { captionFormat: noteFormat }),
              });
            }
          }
        } else if (documentDraft) {
          const format = noteFormat === "markdown" ? "markdown" : "text";
          const fileName = documentFormat(documentDraft.fileName, 0) === format ? documentDraft.fileName : documentDraft.fileName.replace(/\.(txt|md)$/i, format === "markdown" ? ".md" : ".txt");
          const bytes = state.input === documentDraft.text ? documentDraft.bytes : new TextEncoder().encode(state.input);
          itemId = (await createDocument({ fileName, bytes })).id;
        } else {
          const resolved = resolveText();
          if (!resolved.ok) {
            dispatch({ type: "failed", message: resolved.error });
            return;
          }

          if (resolved.classification.type === "link") {
            const { link, created } = await createOrReuseLink({
              url: resolved.classification.url,
              ...(linkNoteDraft.trim() ? { noteContent: linkNoteDraft.trim() } : {}),
              ...(linkNoteDraft.trim() && noteFormat === "markdown" ? { noteFormat: "markdown" as const } : {}),
            });
            itemId = link.id;
            if (!created && linkNoteDraft.trim() && !link.noteContent?.trim()) {
              await updateLink(link.id, {
                url: link.url,
                noteContent: linkNoteDraft,
                noteFormat,
              });
            }
            if (created) {
              void enrichLinkPreview(link.id, link.url);
            }
          } else {
            const note = await createNote({
              content: resolved.classification.content,
              ...(noteFormat === "markdown" ? { format: "markdown" as const } : {}),
            });
            itemId = note.id;
          }
        }

        rememberSavedItem(itemId);
        window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));
      }

      if (!atomicGallery) await applyCaptureOrg(itemId, org, { collectionChoice, tagChoice });
      window.dispatchEvent(new Event(ITEMS_CHANGED_EVENT));

      dispatch({ type: "saved" });
    } catch (caught) {
      if (galleryController?.signal.aborted && !savedItemIdRef.current) {
        setImportNotice(t("galleryCancelled"));
        dispatch({ type: "batchSaved" });
        return;
      }
      trackEvent("save_failed", { reason: saveFailureReason(caught, savedItemIdRef.current !== null) });
      if (savedItemIdRef.current) {
        dispatch({
          type: "failed",
          message: t("savedOrgFailed"),
        });
        return;
      }

      if (caught instanceof ImageValidationError || caught instanceof VideoValidationError || caught instanceof DocumentValidationError) {
        dispatch({ type: "failed", message: itemError(caught) });
      } else if (
        caught instanceof NoteValidationError ||
        caught instanceof LinkValidationError
      ) {
        dispatch({ type: "failed", message: caught.message });
      } else {
        dispatch({ type: "failed", message: t("saveFailed") });
      }
    } finally {
      saveInFlightRef.current = false;
      if (galleryController) { importAbortRef.current = null; setImportCancelling(false); }
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await persistCapture();
  }

  async function confirmLinkConflict(choice: CaptureLinkConflictChoice) {
    await persistCapture({ conflictChoice: choice });
  }

  function cancelLinkConflict() {
    setLinkConflict(null);
  }

  function addDraftTag(name: string) {
    const next = captureOrgDrafts([...draftTagNames, name], null);
    setDraftTagNames(next.tagNames);
    setTagInput("");
  }

  return (
    <>
    <SideDrawer
      open={isActive}
      side={captureSide}
      initialFocus={() => {
        // The drawer itself moves focus a frame later, and a key pressed before that would be lost.
        inputRef.current?.focus();
        return inputRef.current;
      }}
      title={t("title")}
      description={t("description")}
      widthClassName="w-[min(30rem,100vw)]"
      closeDisabled={dismissLocked}
      onOpenChange={(open, eventDetails) => {
        if (open) {
          return;
        }
        if (dismissLocked) {
          eventDetails.cancel();
          return;
        }
        dismissal.requestDismiss(eventDetails);
      }}
    >
      <form
        className={captureStyles["form"]}
        onFocusCapture={dismissal.rememberFocus}
        onSubmit={onSubmit}
        onPaste={onPaste}
        onKeyDown={(event) => {
          if ((event.target as HTMLElement).closest("[role=dialog]") !== event.currentTarget.closest("[role=dialog]")) return;
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.requestSubmit();
          }
        }}
      >
        <ScrollArea
          className="min-h-0 flex-1"
          viewportClassName="scroll-fade overscroll-contain"
          data-testid="capture-scroll-region"
        >
        <p role="status" className="sr-only">{clipboardFilled ? t("clipboardAdded") : null}</p>
        <div className={captureStyles["body"]}>
        {documentReading ? <p role="status" className="text-sm text-text-secondary">{t("readingText")}</p> : null}
        {importSavedCount > 0 ? <p role="status" className="text-sm text-text-secondary">{t("filesSavedDraftKept", { count: importSavedCount })}</p> : null}
        {documentDraft ? <div className="flex items-start gap-3 rounded-input border border-border-control bg-bg-raised p-3">
          <NoteIcon className="mt-0.5 shrink-0 text-text-secondary" />
          <div className="min-w-0 text-sm">
            <p className="break-all font-medium">{documentDraft.fileName.replace(/\.(txt|md)$/i, noteFormat === "markdown" ? ".md" : ".txt")}</p>
            <p className="mt-1 text-xs text-text-secondary">{savingImage ? t("imagesAndTextOneItem") : videoDraft ? t("videoAndTextOneItem") : t("editThenSave")}</p>
          </div>
        </div> : null}
        {videoDraft ? (
          <p className="rounded-input border border-border-control bg-bg-raised px-3 py-2 text-sm text-text-primary">{t("videoFile", { name: videoDraft.file.name })}</p>
        ) : null}
        {imageDrafts.length > 0 && !fileProgress ? (
          <div className="flex flex-col items-start gap-2">
            <ul
              className="flex w-full flex-wrap gap-2"
              aria-label={t("imagesAttached", { count: imageDrafts.length })}
            >
              {imageDrafts.map((draft, index) => (
                <li
                  key={draft.previewUrl}
                  className="shrink-0"
                >
                  <div
                    className="relative size-16 overflow-hidden rounded-lg bg-bg-raised shadow-thumbnail-edge"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
                    <img
                      alt=""
                      className="media-outline size-full object-cover"
                      src={draft.previewUrl}
                    />
                    {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a 24px remove control on a thumbnail corner; IconButton's smallest square is 32px */}
                    <button
                      type="button"
                      aria-label={t("removeImage", { number: index + 1 })}
                      // eslint-disable-next-line keepall/button-class -- the 24px remove button sits on a draft thumbnail's corner, too small for a 32px square
                      className={iconButtonClassName({ size: "md", className: "absolute end-0.5 top-0.5 size-6 rounded-full shadow-sm shrink" })}
                      disabled={composeLocked}
                      onClick={() => removeImageDraft(draft)}
                    >
                      {/* eslint-disable-next-line keepall/button-icon-size -- the 24px remove button carries a 14px glyph */}
                      <CloseIcon className="size-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <Button
              size="sm"
              disabled={composeLocked}
              onClick={() => { clearImageDrafts(); setPreviewKind(null); }}
            >
              {t("removeAllImages")}
            </Button>
          </div>
        ) : null}
        {imageUploadError ? (
          <div className="flex items-start justify-between gap-3 rounded-input border border-border-control bg-bg-raised px-3 py-2" role="alert">
            <div>
              <p className="text-sm font-medium text-text-danger">{imageUploadError}</p>
              <p className="mt-1 text-xs text-text-secondary">{t("noImagesAdded")}</p>
            </div>
            <Button
              size="sm" className="shrink-0"
              onClick={() => {
                imageUploadErrorRef.current = null;
                setImageUploadError(null);
              }}
            >
              {t("dismiss")}
            </Button>
          </div>
        ) : null}
        {imageUpload ? (
          <p
            className="flex items-center gap-2 text-sm text-text-secondary"
            role="status"
            aria-live="polite"
          >
            <span
              className="size-3 animate-spin rounded-full border-2 border-border-control border-t-action-primary"
              aria-hidden="true"
            />
            {t("addingImages", { completed: imageUpload.completed, total: imageUpload.total })}
          </p>
        ) : null}
        {hasFileBatch && !fileProgress ? <CaptureFileList files={fileDrafts!} results={fileResults} disabled={composeLocked}
          onRemove={(index) => { setFileDrafts((files) => files && files.length > 1 ? files.filter((_, position) => position !== index) : null); }} /> : null}
        {!hasFileBatch && fileResults.some((result) => result.status !== "saved") ? <ul aria-label={t("filesNotImported")} className="space-y-2 text-xs text-text-secondary">
          {fileResults.map((result, index) => result.status !== "saved" ? <li key={index}>{common("labelValue", { label: result.fileName, value: result.status === "failed" ? fileImportFailureMessage(tItemErrors, result.failure) : t("notImported") })}</li> : null)}
        </ul> : null}
        {fileQuotaWarning ? <p role="status" className="text-sm text-text-warning">{fileQuotaWarning}</p> : null}
        {savingImage && imageLayoutRequired && !hasFileBatch ? <CaptureImageLayout mode={imageLayout} disabled={composeLocked}
          value={state.input} format={noteFormat} preview={previewKind === "image"} inputRef={inputRef}
          label={documentDraft ? t("textBeneathImages") : t("sourceOrCaption")}
          onModeChange={(mode) => { setImageLayout(mode); setPreviewKind(null); }}
          onChange={changeInput}
          onFormatChange={setNoteFormat} onPreviewChange={(preview) => setPreviewKind(preview ? "image" : null)} /> : null}
        {kind === "note" && !savingImage && !videoDraft && !hasFileBatch ? (
          <NoteEditorControls format={noteFormat} preview={previewKind === "note"} disabled={composeLocked}
            onFormatChange={(format) => { startComposing(); setNoteFormat(format); }}
            onPreviewChange={(preview) => { startComposing(); setPreviewKind(preview ? "note" : null); }} />
        ) : null}
        {imageControlsShown && !imageLayoutRequired && !hasFileBatch ? (
          <NoteEditorControls format={noteFormat} preview={previewKind === "image"} disabled={composeLocked} onFormatChange={setNoteFormat} onPreviewChange={(preview) => setPreviewKind(preview ? "image" : null)} />
        ) : null}
        {previewKind !== "note" && previewKind !== "image" && !hasFileBatch && !(savingImage && imageLayoutRequired) ? (
          <div className="flex flex-col gap-2">
            {documentDraft ? <span className={captureStyles["field-label"]}>{videoDraft ? t("videoTitle") : savingImage ? t("textBeneathImages") : noteFormat === "markdown" ? t("markdownContent") : t("textContent")}</span> : null}
            {kind === "link" && !savingImage && !videoDraft ? <span className="text-sm font-medium text-text-secondary">{t("linkUrl")}</span> : null}
            <label className="sr-only" htmlFor="capture-input">
              {videoDraft ? t("videoTitle") : savingImage
                ? documentDraft ? t("textBeneathImages") : t("sourceOrCaption")
                : documentDraft ? noteFormat === "markdown" ? t("markdownContent") : t("textContent") : t("linkNoteOrImage")}
            </label>
            <ScrollTextarea
              ref={inputRef}
              className={`ui-field w-full rounded-input px-4 py-3 text-sm disabled:opacity-60 ${
                videoDraft ? "min-h-11" : documentDraft ? "min-h-48" : savingImage ? "min-h-16" : kind === "link" ? "min-h-11" : "min-h-24"
              }`}
              id="capture-input"
              placeholder={
                videoDraft ? t("optionalVideoTitle") : savingImage
                  ? t("sourceOrCaption")
                  : kind === "link" ? "https://example.com/page" : t("pasteAnything")
              }
              value={state.input}
              onCompositionStart={startComposing}
              onChange={(event) => changeInput(event.target.value)}
              disabled={composeLocked}
            />
          </div>
        ) : null}
        {kind === "note" && !savingImage && !videoDraft && !hasFileBatch && previewKind === "note" ? (
          <ScrollArea role="region" aria-label={t("notePreview")} className={documentDraft ? FILE_PREVIEW_CLASS : CAPTURE_PREVIEW_CLASS} viewportClassName="scroll-fade min-h-0 flex-1 overscroll-contain p-4">
            {documentDraft ? <DocumentText text={state.input} format={noteFormat === "markdown" ? "markdown" : "text"} /> : <NoteContent content={state.input} format={noteFormat} />}
          </ScrollArea>
        ) : null}
        {savingImage && !imageLayoutRequired && !hasFileBatch && previewKind === "image" ? (
          <ScrollArea role="region" aria-label={t("imageNotePreview")} className={documentDraft ? FILE_PREVIEW_CLASS : CAPTURE_PREVIEW_CLASS} viewportClassName="scroll-fade min-h-0 flex-1 overscroll-contain p-4">
            {documentDraft ? <DocumentText text={state.input} format={noteFormat === "markdown" ? "markdown" : "text"} /> : <NoteContent content={state.input} format={noteFormat} />}
          </ScrollArea>
        ) : null}
        {videoDraft && !hasFileBatch ? (
          <div className={captureStyles["note-editor"]}>
            {previewKind === "video" ? <span className={captureStyles["field-label"]}>{t("notesOptional")}</span> : <label className={captureStyles["field-label"]} htmlFor="capture-video-note">{t("notesOptional")}</label>}
            <NoteEditorControls format={noteFormat} preview={previewKind === "video"} disabled={composeLocked} onFormatChange={setNoteFormat} onPreviewChange={(preview) => setPreviewKind(preview ? "video" : null)} />
            {previewKind !== "video" ? <ScrollTextarea id="capture-video-note" className={captureStyles["note-input"]} placeholder={t("videoNotePlaceholder")} value={videoNoteDraft} disabled={composeLocked} onChange={(event) => setVideoNoteDraft(event.target.value)} /> : null}
            {previewKind === "video" ? <ScrollArea role="region" aria-label={t("videoNotePreview")} className={CAPTURE_PREVIEW_CLASS} viewportClassName="scroll-fade min-h-0 flex-1 overscroll-contain p-4"><NoteContent content={videoNoteDraft} format={noteFormat} /></ScrollArea> : null}
          </div>
        ) : null}
        {linkNoteShown ? (
          <div className={captureStyles["note-editor"]}>
            <div className={captureStyles["note-head"]}>
              {linkNotePreviewed ? (
                <span className={captureStyles["field-label"]}>{t("yourNoteOptional")}</span>
              ) : (
                <label className={captureStyles["field-label"]} htmlFor="capture-link-note">{t("yourNoteOptional")}</label>
              )}
              {linkNoteControls !== "link" ? null : <NoteEditorControls format={noteFormat} preview={linkNotePreviewed} disabled={composeLocked} onFormatChange={setNoteFormat} onPreviewChange={(preview) => setPreviewKind(preview ? "link" : null)} />}
            </div>
            {linkNotePreviewed ? (
              <ScrollArea role="region" aria-label={t("personalNotePreview")} className={`${CAPTURE_PREVIEW_CLASS} h-28`} viewportClassName="scroll-fade min-h-0 flex-1 overscroll-contain p-4">
                <NoteContent content={linkNoteDraft} format={noteFormat} />
              </ScrollArea>
            ) : (
              <ScrollTextarea id="capture-link-note" className={captureStyles["note-input"]} placeholder={t("linkNotePlaceholder")} value={linkNoteDraft} disabled={composeLocked} onChange={(event) => {
                setLinkNoteDraft(event.target.value);
                setLinkNoteOpen(true);
                if (!event.target.value.trim()) setPreviewKind(null);
              }} />
            )}
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <input
            ref={fileInputRef}
            accept={CAPTURE_FILE_ACCEPT}
            aria-label={t("chooseFiles")}
            data-capture-files
            className="sr-only"
            type="file"
            disabled={composeLocked}
            multiple
            onChange={(event) => {
              void onPickFiles(event.target.files ?? undefined);
              event.target.value = "";
            }}
          />
          <Button
            size="sm"
            disabled={composeLocked}
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadIcon /><span>{t("addFiles")}</span>
          </Button>
          {videoDraft ? (
            <Button size="sm" disabled={composeLocked} onClick={removeVideo}>{t("removeVideo")}</Button>
          ) : null}
          {!savingImage && !videoDraft && !documentDraft && !hasFileBatch ? (
            state.input.trim() || linkNoteDraft.trim() ? <div className="ms-auto flex items-center gap-2">
              <p className="text-xs text-text-secondary">{t(`savingAs.${kind}`)}</p>
              {classified === "link" ? <CaptureTypeMenu value={kind} disabled={composeLocked}
                onChange={(next) => dispatch({ type: "override", kind: next === "link" ? null : "note" })} /> : null}
            </div> : null
          ) : (
            <p className="ms-auto text-xs text-text-secondary">
              {hasFileBatch ? t("eachFileSeparately") : imageLayoutRequired && imageLayout !== "gallery" ? imageLayout === "separate" ? t("separateImageItems") : t("chooseImageLayout") : videoDraft ? t("savingAsVideo") : documentDraft && !savingImage ? t("savingAs.note") : imageDrafts.length > 1
                ? t("oneItemSeveralPhotos")
                : t("savingAsImage")}
            </p>
          )}
        </div>
        <CaptureOrgPanel
          tagNames={draftTagNames}
          tagInput={tagInput}
          collectionName={draftCollectionName}
          collectionInput={collectionInput}
          tagSuggestions={tagSuggestions}
          collectionSuggestions={collectionSuggestions}
          disabled={orgLocked || linkConflict !== null}
          onTagInputChange={setTagInput}
          onAddTag={addDraftTag}
          onRemoveTag={(name) =>
            setDraftTagNames((current) =>
              current.filter((entry) => entry !== name),
            )
          }
          onCollectionInputChange={setCollectionInput}
          onSetCollection={(name) => {
            const next = captureOrgDrafts([], name);
            setDraftCollectionName(next.collectionName);
            setCollectionInput("");
          }}
          onClearCollection={() => setDraftCollectionName(null)}
        />
        {state.error ? (
          <p className="text-sm text-text-danger" role="alert">
            {state.error}
          </p>
        ) : null}
        {importNotice ? <p role="status" className="text-sm text-text-secondary">{importNotice}</p> : null}
        </div>
        </ScrollArea>
        <div
          className={captureStyles["footer"]}
          data-testid="capture-footer"
        >
          <div className="relative grid min-h-16 w-full items-center">
            <div
              data-testid="capture-actions"
              aria-hidden={saved}
              inert={saved}
              className={`col-start-1 row-start-1 flex w-full flex-wrap items-center justify-end gap-2 transition-[opacity,translate] duration-(--motion-moderate-exit) ease-standard motion-reduce:transition-opacity ${saved ? "-translate-y-1 opacity-0" : "translate-y-0 opacity-100"}`}
            >
              <Button
                className="me-auto"
                disabled={bulkImportLocked}
                onClick={openBulkImport}
              >
                {t("bulkImport")}
              </Button>
              <Button
                disabled={dismissLocked}
                onClick={(event) => {
                  // Done can turn into Cancel under the pointer, so a double-click must not discard the text it kept.
                  if (event.detail > 1) return;
                  if (batchSavedSome) finishBatch();
                  else dismiss();
                }}
              >
                {batchSavedSome ? t("done") : t("cancel")}
              </Button>
              <Button
                variant="primary"
                type="submit"
                disabled={
                  state.status === "saving" ||
                  state.status === "reading" ||
                  imageUpload !== null ||
                  videoPreparing ||
                  documentReading ||
                  folderImportBusy ||
                  imageLayoutRequired && !hasFileBatch && !imageLayout ||
                  bookmarksImportBusy ||
                  imageUploadError !== null
                }
              >
                {state.status === "saving" ? t("saving") : fileResults.some((result) => result.status === "cancelled") ? t("continueImport") : fileResults.some((result) => result.status === "failed") ? t("retryFailed") : t("save")}
              </Button>
              <p className={captureStyles["footer-hint"]}>{t("saveHint")}</p>
            </div>
            <div
              data-testid="capture-saved"
              aria-hidden={!saved}
              className={`pointer-events-none col-start-1 row-start-1 flex w-full items-center justify-center gap-2.5 transition-[opacity,translate] delay-60 duration-(--motion-moderate-enter) ease-standard motion-reduce:transition-opacity ${saved ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0"}`}
            >
              <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-action-primary text-text-on-action">
                <CheckIcon className="size-4.5" strokeWidth={2} />
              </span>
              {saved ? <p role="status" className="text-sm font-medium text-text-primary">{t("saved")}</p> : null}
            </div>
          </div>
        </div>
      </form>
      <CaptureImportProgressDialog onCancel={cancelCaptureImport} cancelling={importCancelling} progress={fileProgress ?? (bulkImagesPreparing && imageUpload
        ? { stage: "preparing-images", done: imageUpload.completed, total: imageUpload.total, fileName: imageUpload.fileName, saved: 0, failed: 0 }
        : state.status === "saving" && imageLayoutRequired && imageLayout === "gallery" && !hasFileBatch
          ? { stage: "saving-gallery", done: 0, total: imageDrafts.length, saved: 0, failed: 0 } : null)} />
      {isActive ? (
        <ModalDialog
          open={bulkImportOpen}
          onOpenChange={setBulkImportOpen}
          title={t("bulkImport")}
          description={t("bulkImportDescription")}
          busy={folderImportBusy || bookmarksImportBusy}
          footer={(
            <Button
              disabled={folderImportBusy || bookmarksImportBusy}
              onClick={() => setBulkImportOpen(false)}
            >
              {t("done")}
            </Button>
          )}
        >
          <div className="space-y-3">
            <BulkFileImport
              onSelect={(files, collectionName, quotaWarning) => {
                setBulkImportOpen(false);
                setDraftCollectionName(collectionName.trim() || null);
                setCollectionInput("");
                setFileQuotaWarning(quotaWarning);
                void stageFiles(files, true);
              }}
              buttonSize="lg" buttonClassName="inline-block w-full text-start"
              disabled={composeLocked}
              defaultCollectionName={draftCollectionName ?? collectionInput.trim()}
              onBusyChange={setFolderImportBusy}
            />
            <BookmarksImport
              buttonSize="lg" buttonClassName="inline-block w-full text-start"
              label={t("importBookmarks")}
              description={t("importBookmarksDescription")}
              disabled={composeLocked}
              onBusyChange={setBookmarksImportBusy}
            />
          </div>
        </ModalDialog>
      ) : null}
      <ConfirmDialog {...dismissal.confirmationProps} />
      <CaptureLinkConflictDialog
        conflict={linkConflict}
        busy={state.status === "saving"}
        onConfirm={(choice) => void confirmLinkConflict(choice)}
        onCancel={cancelLinkConflict}
      />
    </SideDrawer>
    </>
  );
}
