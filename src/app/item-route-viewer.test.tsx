import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { Button } from "@/components/ui/primitives/button";
import { ContextMenu } from "@/components/ui/primitives/context-menu";
import { ConfirmDialog } from "@/components/ui/composed/confirm-dialog";
import { ItemRouteViewer } from "./item-route-viewer";

const router = vi.hoisted(() => ({ back: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({ ...await importOriginal<object>(), useRouter: () => router }));

beforeEach(() => vi.clearAllMocks());

function openViewer() {
  render(<ItemRouteViewer itemId="one">
    <ContextMenu.Root>
      <ContextMenu.Trigger render={<Button />}>Red</ContextMenu.Trigger>
      <ContextMenu.Portal><ContextMenu.Positioner><ContextMenu.Popup aria-label="Color actions"><ContextMenu.Item>Copy color</ContextMenu.Item></ContextMenu.Popup></ContextMenu.Positioner></ContextMenu.Portal>
    </ContextMenu.Root>
  </ItemRouteViewer>);
  return screen.getByRole("button", { name: "Red" });
}

test("Escape closes a menu that has not taken focus yet, and leaves the item open", async () => {
  const swatch = openViewer();
  swatch.focus();
  fireEvent.contextMenu(swatch, { clientX: 100, clientY: 100 });
  const menu = screen.getByRole("menu", { name: "Color actions" });
  // Base UI moves focus into the menu a frame after showing it.
  expect(swatch).toHaveFocus();

  fireEvent.keyDown(swatch, { key: "Escape" });
  expect(router.back).not.toHaveBeenCalled();
  await waitFor(() => expect(!menu.isConnected || menu.hasAttribute("data-closed")).toBe(true));

  fireEvent.keyDown(swatch, { key: "Escape" });
  expect(router.back).toHaveBeenCalledOnce();
});

function DeleteItem() {
  const [open, setOpen] = useState(false);
  return <>
    <Button onClick={() => setOpen(true)}>Delete</Button>
    <ConfirmDialog open={open} onOpenChange={setOpen} title="Delete item?" description="It moves to Trash." confirmLabel="Move to Trash" onConfirm={() => {}} />
  </>;
}

test("Escape closes a dialog that has not taken focus yet, and leaves the item open", async () => {
  render(<ItemRouteViewer itemId="one"><DeleteItem /></ItemRouteViewer>);
  const opener = screen.getByRole("button", { name: "Delete" });
  opener.focus();
  fireEvent.click(opener);
  expect(screen.getByRole("dialog", { name: "Delete item?" })).toBeInTheDocument();
  expect(opener).toHaveFocus();

  fireEvent.keyDown(opener, { key: "Escape" });
  expect(router.back).not.toHaveBeenCalled();
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Delete item?" })).not.toBeInTheDocument());
});
