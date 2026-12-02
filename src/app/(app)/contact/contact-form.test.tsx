import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { toast } from "@/components/ui/primitives/toaster";
import { LanguageOverrideContext } from "@/i18n/use-translations";
import { ContactForm } from "./contact-form";

vi.mock("@/components/ui/primitives/toaster", () => ({
  toast: { success: vi.fn() },
  Toaster: () => null,
}));

const transport = vi.fn();
beforeEach(() => {
  transport.mockReset();
  vi.mocked(toast.success).mockClear();
  vi.stubGlobal("fetch", transport);
});

function fillMessage() {
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Ada" } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ada@example.com" } });
  fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Export fails" } });
}

function chooseTopic(label: string) {
  fireEvent.click(screen.getByLabelText("Topic"));
  const option = screen.getByRole("option", { name: label });
  fireEvent.pointerDown(option, { pointerType: "mouse", button: 0 });
  fireEvent.click(option, { detail: 1 });
}

test("unconfigured form remains editable with useful copy and GitHub reports", async () => {
  transport.mockResolvedValue(Response.json({ available: false }));
  render(<ContactForm />);
  await screen.findByText(/Email sending isn't available yet/);
  expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
  fillMessage();
  chooseTopic("Bug report");
  fireEvent.change(screen.getByLabelText("Browser and device"), { target: { value: "Firefox on Linux" } });
  fireEvent.change(screen.getByLabelText("Steps to reproduce"), { target: { value: "Click export" } });
  const link = screen.getByRole("link", { name: "Open GitHub draft" });
  const body = new URL(link.getAttribute("href")!).searchParams.get("body");
  expect(body).toContain("Export fails");
  expect(body).toContain("Click export");
  expect(body).toContain("Firefox on Linux");
  expect(body).not.toContain("ada@example.com");
  expect(transport).toHaveBeenCalledTimes(1);
});

test("pending disables resubmission and provider failure preserves the draft", async () => {
  let fail!: (response: Response) => void;
  transport.mockResolvedValueOnce(Response.json({ available: true }));
  transport.mockImplementationOnce(() => new Promise(resolve => { fail = resolve; }));
  render(<ContactForm />);
  await waitFor(() => expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled());
  fillMessage();
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  expect(screen.getByRole("button", { name: "Sending…" })).toBeDisabled();
  fail(Response.json({ error: "Private provider details" }, { status: 502 }));
  await screen.findByRole("alert");
  expect(screen.getByLabelText("Message")).toHaveValue("Export fails");
  expect(screen.getByLabelText("Email")).toHaveValue("ada@example.com");
  expect(screen.queryByText(/Private provider/)).not.toBeInTheDocument();
  expect(screen.queryByText(/submitted/)).not.toBeInTheDocument();
});

test("only accepted delivery shows confirmation", async () => {
  transport.mockResolvedValueOnce(Response.json({ available: true }));
  transport.mockResolvedValueOnce(Response.json({ accepted: true }));
  render(<ContactForm />);
  await waitFor(() => expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled());
  fillMessage();
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  await waitFor(() => expect(toast.success).toHaveBeenCalledExactlyOnceWith("Message sent."));
  expect(screen.getByRole("button", { name: "Message submitted" })).toBeDisabled();
  expect(screen.getByLabelText("Message")).toHaveValue("Export fails");
  expect(document.querySelector("select#contact-topic")).not.toBeInTheDocument();
});

test("clipboard failure opens a selectable report without losing its contents", async () => {
  transport.mockResolvedValue(Response.json({ available: false }));
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error("Denied")) } });
  render(<ContactForm />);
  fillMessage();
  fireEvent.click(screen.getByRole("button", { name: "Copy report" }));
  const report = await screen.findByLabelText("Report to copy");
  await waitFor(() => expect(report).toHaveFocus());
  expect((report as HTMLTextAreaElement).value).toContain("Export fails");
});

test("long reports remain available in full when they cannot fit a GitHub URL", async () => {
  transport.mockResolvedValue(Response.json({ available: false }));
  render(<ContactForm />);
  const message = "失敗".repeat(2400);
  fireEvent.change(screen.getByLabelText("Message"), { target: { value: message } });
  chooseTopic("Bug report");
  fireEvent.change(screen.getByLabelText("Steps to reproduce"), { target: { value: "Repeat export. ".repeat(140) } });
  expect(screen.getByRole("link", { name: "Open GitHub issue" })).toHaveAttribute("href", "https://github.com/MedLines/keepall/issues/new");
  expect(screen.getByText(/too long for a GitHub link/)).toBeInTheDocument();
  expect((screen.getByLabelText("Report to copy") as HTMLTextAreaElement).value).toContain(message);
});

 test("rate limit gives a safe retry time and preserves the draft", async () => {
  transport.mockResolvedValueOnce(Response.json({ available: true }));
  transport.mockResolvedValueOnce(Response.json({ error: "private details" }, { status: 429, headers: { "Retry-After": "153" } }));
  render(<ContactForm />);
  await waitFor(() => expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled());
  fillMessage();
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Please try again in 3 minutes");
  expect(screen.getByLabelText("Message")).toHaveValue("Export fails");
  expect(screen.queryByText(/private details/)).not.toBeInTheDocument();
});

test("recorded message with uncertain email is explained without claiming submission", async () => {
  transport.mockResolvedValueOnce(Response.json({ available: true }));
  transport.mockResolvedValueOnce(Response.json({ recorded: true }, { status: 502 }));
  render(<ContactForm />);
  await waitFor(() => expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled());
  fillMessage();
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Your message was recorded");
  expect(screen.getByLabelText("Message")).toHaveValue("Export fails");
  expect(screen.queryByText(/Message sent/)).not.toBeInTheDocument();
});

test("temporary database failure preserves a retryable draft", async () => {
  transport.mockResolvedValueOnce(Response.json({ available: true }));
  transport.mockResolvedValueOnce(Response.json({}, { status: 503 }));
  transport.mockResolvedValueOnce(Response.json({ accepted: true }));
  render(<ContactForm />);
  await waitFor(() => expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled());
  fillMessage();
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Sending is temporarily unavailable");
  expect(screen.getByLabelText("Message")).toHaveValue("Export fails");
  expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled();
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  await waitFor(() => expect(toast.success).toHaveBeenCalledExactlyOnceWith("Message sent."));
  expect(screen.getByRole("button", { name: "Message submitted" })).toBeDisabled();
});

test("a French form says the report stays in English for support", async () => {
  transport.mockResolvedValue(Response.json({ available: false }));
  render(<LanguageOverrideContext value="fr"><ContactForm /></LanguageOverrideContext>);
  expect(await screen.findByText("Le rapport est rédigé en anglais pour l’assistance Keepall.")).toBeInTheDocument();
});

test("an English form leaves the report language note out", async () => {
  transport.mockResolvedValue(Response.json({ available: false }));
  render(<ContactForm />);
  await screen.findByText(/Email sending isn't available yet/);
  expect(screen.queryByText(/written in English/)).not.toBeInTheDocument();
});
