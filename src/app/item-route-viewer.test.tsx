import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { Button } from "@/components/ui/primitives/button";
import { ContextMenu } from "@/components/ui/primitives/context-menu";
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
