import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, afterEach, expect, test, vi } from "vitest";
import { BackupFolderControls } from "./backup-folder-controls";
import { BackupFolderError } from "@/persistence/backup-folder";
import type { BackupFolderHandle, BackupFolderSettings } from "@/persistence/backup-settings";

const mocks = vi.hoisted(() => ({
  supportsFolderBackups: vi.fn(), chooseBackupFolder: vi.fn(), connectBackupFolder: vi.fn(),
  saveFolderBackup: vi.fn(), disableBackupFolder: vi.fn(), observeBackupFolderStatus: vi.fn(),
}));
vi.mock("@/persistence/backup-settings", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/persistence/backup-settings")>(), ...mocks,
}));

let emit: (settings: BackupFolderSettings | undefined, hasPendingChanges?: boolean) => void;
let current: BackupFolderSettings | undefined;
const directory = {
  name: "Keepall Backups", kind: "directory",
  queryPermission: vi.fn().mockResolvedValue("granted"),
  requestPermission: vi.fn().mockResolvedValue("granted"),
} as unknown as BackupFolderHandle;

function settings(completed = true): BackupFolderSettings {
  return {
    id: "folder", libraryId: "library", connectionId: "connection", enabled: true, directory,
    completed: completed ? [{ libraryId: "library", snapshotId: "snapshot", fileName: "saved.keepall.zip", exportedAt: 123, completedAt: 456, byteLength: 100 }] : [],
    lastError: null, cleanupWarning: null,
  };
}

beforeEach(() => {
  current = undefined;
  for (const mock of Object.values(mocks)) mock.mockReset();
  directory.queryPermission = vi.fn().mockResolvedValue("granted");
  directory.requestPermission = vi.fn().mockResolvedValue("granted");
  mocks.supportsFolderBackups.mockReturnValue(true);
  mocks.chooseBackupFolder.mockResolvedValue(directory);
  mocks.observeBackupFolderStatus.mockImplementation((listener) => {
    emit = (next, hasPendingChanges = false) => { current = next; listener({ settings: next, hasPendingChanges }); };
    queueMicrotask(() => emit(current));
    return () => {};
  });
  mocks.connectBackupFolder.mockImplementation(async () => emit(settings()));
  mocks.saveFolderBackup.mockResolvedValue(undefined);
  mocks.disableBackupFolder.mockImplementation(async () => emit({ ...settings(), enabled: false }));
});
afterEach(() => vi.restoreAllMocks());

test("starts off, explains folder access, and saves the first backup only after a click", async () => {
  render(<BackupFolderControls />);
  const choose = await screen.findByRole("button", { name: "Choose backup folder" });
  expect(screen.getByText(/read and write access/i)).toBeVisible();
  expect(screen.getByText(/future visits and app updates/i)).toBeVisible();
  expect(screen.getByText("Every 30 minutes")).toBeVisible();
  expect(screen.getByText("Changes only")).toBeVisible();
  expect(screen.getByText("Latest 3 copies")).toBeVisible();
  expect(screen.getByText(/Runs while Keepall is open/i)).toBeVisible();
  expect(mocks.chooseBackupFolder).not.toHaveBeenCalled();
  fireEvent.click(choose);
  expect(await screen.findByText("Keepall Backups")).toBeVisible();
  await waitFor(() => expect(screen.getByRole("button", { name: "Back up now" })).toBeEnabled());
  expect(screen.getByText("Last verified backup")).toBeVisible();
  expect(mocks.connectBackupFolder).toHaveBeenCalledOnce();
});

test("canceling the picker leaves folder backups off without an error", async () => {
  mocks.chooseBackupFolder.mockResolvedValue(null);
  render(<BackupFolderControls />);
  fireEvent.click(await screen.findByRole("button", { name: "Choose backup folder" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Choose backup folder" })).toBeEnabled());
  expect(mocks.connectBackupFolder).not.toHaveBeenCalled();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("reload remembers success and revoked access needs an explicit reconnect", async () => {
  current = settings();
  directory.queryPermission = vi.fn().mockResolvedValue("prompt");
  render(<BackupFolderControls />);
  const reconnect = await screen.findByRole("button", { name: "Reconnect folder" });
  expect(directory.requestPermission).not.toHaveBeenCalled();
  expect(screen.getByText("Last verified backup")).toBeVisible();
  fireEvent.click(reconnect);
  await waitFor(() => expect(directory.requestPermission).toHaveBeenCalledOnce());
  await waitFor(() => expect(mocks.connectBackupFolder).toHaveBeenCalledOnce());
});

test("an unsuccessful first backup shows failure and offers retry without a success date", async () => {
  mocks.connectBackupFolder.mockImplementation(async () => {
    const error = new BackupFolderError("write-failed");
    emit({ ...settings(false), lastError: error.message, lastErrorReason: error.reason });
    throw error;
  });
  render(<BackupFolderControls />);
  fireEvent.click(await screen.findByRole("button", { name: "Choose backup folder" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not save the backup. Check folder access and available disk space.");
  expect(screen.getByText("No completed backup yet")).toBeVisible();
  expect(screen.getByRole("button", { name: "Back up now" })).toBeEnabled();
});

test("turning off during a pending backup cancels it and keeps existing files", async () => {
  current = settings();
  let finish!: () => void;
  let signal: AbortSignal | undefined;
  mocks.saveFolderBackup.mockImplementation((nextSignal) => {
    signal = nextSignal;
    return new Promise<void>((resolve) => { finish = resolve; });
  });
  render(<BackupFolderControls />);
  fireEvent.click(await screen.findByRole("button", { name: "Back up now" }));
  fireEvent.click(screen.getByRole("button", { name: "Turn off folder backups" }));
  expect(signal?.aborted).toBe(true);
  await waitFor(() => expect(mocks.disableBackupFolder).toHaveBeenCalledOnce());
  finish();
  expect(await screen.findByRole("button", { name: "Enable folder backups" })).toBeVisible();
  expect(screen.getByText("Last verified backup")).toBeVisible();
});

test("unsupported browsers explain the manual export fallback", async () => {
  mocks.supportsFolderBackups.mockReturnValue(false);
  render(<BackupFolderControls />);
  expect(await screen.findByText(/folder backups are not supported/i)).toBeVisible();
  expect(screen.getByText(/Export backup above/i)).toBeVisible();
  expect(screen.queryByRole("button", { name: "Choose backup folder" })).not.toBeInTheDocument();
  expect(mocks.chooseBackupFolder).not.toHaveBeenCalled();
});

test("backup coverage follows edits and a completed backup without claiming failed saves are current", async () => {
  current = settings();
  render(<BackupFolderControls />);
  expect(await screen.findByText("Up to date")).toBeVisible();
  act(() => emit(current, true));
  expect(await screen.findByText("Changes waiting for backup")).toBeVisible();
  act(() => emit({ ...settings(), lastError: "Disk full" }, true));
  expect(await screen.findByRole("alert")).toHaveTextContent("Disk full");
  expect(screen.getByText("Changes waiting for backup")).toBeVisible();
  act(() => emit(settings(), false));
  expect(await screen.findByText("Up to date")).toBeVisible();
  act(() => emit({ ...settings(), enabled: false }, true));
  await waitFor(() => expect(screen.queryByText("Backup coverage")).not.toBeInTheDocument());
  expect(directory.requestPermission).not.toHaveBeenCalled();
});
