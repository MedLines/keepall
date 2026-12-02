import { act, render, waitFor } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getTranslations } from "@/i18n/server";
import { LanguageOverrideContext } from "@/i18n/use-translations";
import { formatDocumentTitle, useDocumentTitle, type DocumentTitleParts } from "./document-title";

function DocumentTitle({ parts }: { parts: DocumentTitleParts | null }) {
  useDocumentTitle(parts);
  return null;
}

describe("formatDocumentTitle", () => {
  it("puts the page first and the product name last", () => {
    const t = getTranslations("en", "DocumentTitle");
    expect(formatDocumentTitle(t, ["Moodboard"])).toBe("Moodboard · Keepall");
    expect(formatDocumentTitle(t, ["Storage & backups", "Settings"])).toBe("Storage & backups · Settings · Keepall");
  });

  it("leaves user text as it is in every language", () => {
    expect(formatDocumentTitle(getTranslations("fr", "DocumentTitle"), ["{Notes} d’été"])).toBe("{Notes} d’été · Keepall");
  });
});

describe("useDocumentTitle", () => {
  let routeTitle: HTMLTitleElement;
  beforeEach(() => {
    routeTitle = document.createElement("title");
    routeTitle.textContent = "Keepall";
    document.head.append(routeTitle);
  });
  afterEach(() => routeTitle.remove());

  it("names the tab while mounted and gives the previous title back on unmount", () => {
    const view = render(<DocumentTitle parts={["Moodboard"]} />);
    expect(document.title).toBe("Moodboard · Keepall");

    view.rerender(<DocumentTitle parts={["Trash"]} />);
    expect(document.title).toBe("Trash · Keepall");

    view.unmount();
    expect(document.title).toBe("Keepall");
  });

  it("lets the newest title win, so closing an item view returns to the library's", () => {
    const library = render(<DocumentTitle parts={["Moodboard"]} />);
    const item = render(<DocumentTitle parts={["Kyoto trip"]} />);
    expect(document.title).toBe("Kyoto trip · Keepall");

    item.unmount();
    expect(document.title).toBe("Moodboard · Keepall");
    library.unmount();
  });

  it("keeps its title first when the route inserts its metadata title again", async () => {
    const view = render(<DocumentTitle parts={["Moodboard"]} />);
    const metadata = document.createElement("title");
    metadata.textContent = "Keepall";
    document.head.prepend(metadata);
    await waitFor(() => expect(document.title).toBe("Moodboard · Keepall"));
    view.unmount();
    metadata.remove();
  });

  it("keeps its title when the route's metadata title hydrates after it", async () => {
    // routeTitle stands in for the server-rendered metadata title. A <title> that hydrates has no DOM node of its
    // own, so React adopts the document's first <title> and rewrites its text: that must not be the hook's.
    const view = render(<DocumentTitle parts={["Trash"]} />);
    expect(document.title).toBe("Trash · Keepall");
    const container = document.createElement("div");
    document.body.append(container);
    let metadata: Root | undefined;
    await act(async () => { metadata = hydrateRoot(container, <title>Keepall</title>); });
    await waitFor(() => expect(document.title).toBe("Trash · Keepall"));
    await act(async () => metadata?.unmount());
    await waitFor(() => expect(document.title).toBe("Trash · Keepall"));
    view.unmount();
    container.remove();
  });

  it("keeps an older caller behind a newer one when its text changes", () => {
    const library = render(<DocumentTitle parts={["Moodboard"]} />);
    const item = render(<DocumentTitle parts={["Kyoto trip"]} />);
    library.rerender(<DocumentTitle parts={["Trash"]} />);
    expect(document.title).toBe("Kyoto trip · Keepall");
    item.unmount();
    expect(document.title).toBe("Trash · Keepall");
    library.unmount();
  });

  it("leaves the tab alone without a name", () => {
    const view = render(<DocumentTitle parts={null} />);
    expect(document.title).toBe("Keepall");
    view.rerender(<DocumentTitle parts={["  "]} />);
    expect(document.title).toBe("Keepall");
  });

  it("follows the interface language", () => {
    const view = render(<LanguageOverrideContext value="en-XA"><DocumentTitle parts={["Moodboard"]} /></LanguageOverrideContext>);
    expect(document.title).toContain("Moodboard · ");
    expect(document.title).not.toBe("Moodboard · Keepall");
    view.unmount();
  });
});
