"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "@/components/ui/toaster";
import { useLanguage, useTranslations, type Translations } from "@/i18n/use-translations";
import { ArrowRightIcon } from "@/components/ui/icons";
import { ShellTopMenu } from "../shell-top-menu";
import { useSitePath } from "../use-site-path";
import { contactLimits, contactReport, contactTopics, type ContactFields, type ContactTopic } from "./contact-fields";

const emptyFields: ContactFields = {
  name: "", email: "", topic: "help", message: "", browser: "", steps: "", expected: "", actual: "", website: "",
};
const topics = Object.keys(contactTopics) as ContactTopic[];

function submissionError(t: Translations<"ContactForm">, response: Response, result: unknown): string {
  if (response.status === 429) {
    const seconds = Number(response.headers.get("Retry-After"));
    const minutes = Number.isInteger(seconds) && seconds >= 1 && seconds <= 3600 ? Math.ceil(seconds / 60) : null;
    return minutes ? t("rateLimitedRetry", { minutes }) : t("rateLimited");
  }
  if (!!result && typeof result === "object" && "recorded" in result && result.recorded === true) {
    return t("notificationUnconfirmed");
  }
  if (response.status === 503) return t("unavailableNow");
  return response.status === 400 || response.status === 413 ? t("invalidFields") : t("sendError");
}

export function ContactForm() {
  const t = useTranslations("ContactForm");
  const sitePath = useSitePath();
  // The report stays in English for support, so translated pages say so.
  const showReportLanguage = useLanguage() !== "en";
  const topicOptions = topics.map(value => ({ value, label: t(`topics.${value}`) }));
  const [fields, setFields] = useState(emptyFields);
  const [availability, setAvailability] = useState<"checking" | "ready" | "unavailable">("checking");
  const [status, setStatus] = useState<"idle" | "pending" | "success" | "error">("idle");
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [showReport, setShowReport] = useState(false);
  const reportRef = useRef<HTMLTextAreaElement>(null);
  const sending = useRef(false);
  const [topicMenuRoot, setTopicMenuRoot] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let mounted = true;
    fetch("/api/contact", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const data: unknown = await response.json();
        if (mounted) setAvailability(response.ok && !!data && typeof data === "object" && "available" in data && data.available === true ? "ready" : "unavailable");
      })
      .catch(() => { if (mounted) setAvailability("unavailable"); })
      .finally(() => clearTimeout(timeout));
    return () => { mounted = false; clearTimeout(timeout); controller.abort(); };
  }, []);

  function updateField(key: keyof ContactFields, value: string) {
    setFields(previous => ({ ...previous, [key]: value }));
    setStatus("idle");
    setError("");
    setCopyStatus("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (availability !== "ready" || sending.current) return;
    sending.current = true;
    setStatus("pending");
    setError("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields), signal: AbortSignal.timeout(25000),
      });
      const result: unknown = await response.json();
      if (response.ok && !!result && typeof result === "object" && "accepted" in result && result.accepted === true) {
        setStatus("success");
        toast.success(t("sent"));
      } else {
        setError(submissionError(t, response, result));
        setStatus("error");
      }
    } catch {
      setError(t("sendError"));
      setStatus("error");
    } finally { sending.current = false; }
  }

  const report = contactReport(fields);
  const githubUrl = new URL("https://github.com/MedLines/keepall/issues/new");
  githubUrl.searchParams.set("title", `[${contactTopics[fields.topic]}]`);
  githubUrl.searchParams.set("body", report);
  const longReport = githubUrl.href.length > 8000;

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(report);
      setCopyStatus(t("reportCopied"));
    } catch {
      setShowReport(true);
      setCopyStatus(t("selectReport"));
      requestAnimationFrame(() => { reportRef.current?.focus(); reportRef.current?.select(); });
    }
  }

  return <div className="kc-contact">
    <div className="kc-availability" role="status">
      {availability === "checking" && t("checking")}
      {availability === "unavailable" && t("unavailable")}
      {availability === "ready" && t("ready")}
    </div>
    <form onSubmit={submit} className="kc-form" aria-label={t("formLabel")} aria-describedby="contact-privacy">
      <fieldset disabled={status === "pending"}>
        <legend className="kc-sr-only">{t("legend")}</legend>
        <div className="kc-pair">
          <div className="kc-field"><label htmlFor="contact-name">{t("name")}</label><input id="contact-name" name="name" autoComplete="name" value={fields.name} required maxLength={contactLimits.name} onChange={event => updateField("name", event.target.value)} /></div>
          <div className="kc-field"><label htmlFor="contact-email">{t("email")}</label><input id="contact-email" name="email" type="email" autoComplete="email" value={fields.email} required maxLength={contactLimits.email} onChange={event => updateField("email", event.target.value)} /></div>
        </div>
        <div className="kc-field"><label htmlFor="contact-topic">{t("topic")}</label><div className="kc-select" ref={setTopicMenuRoot}><ShellTopMenu<ContactTopic> id="contact-topic" variant="field" ariaLabel={t("topic")} value={fields.topic} options={topicOptions} onChange={value => updateField("topic", value)} portalContainer={topicMenuRoot} /></div></div>
        <div className="kc-field"><label htmlFor="contact-message">{t("message")}</label><textarea id="contact-message" name="message" value={fields.message} rows={6} required maxLength={contactLimits.message} aria-describedby="contact-message-hint" onChange={event => updateField("message", event.target.value)} /><span id="contact-message-hint" className="kc-hint">{t("messageHint")}</span></div>
        {fields.topic === "bug" && <fieldset className="kc-bug-fields"><legend>{t("bugLegend")}</legend><p className="kc-hint">{t("bugHint")}</p>
          <div className="kc-field"><label htmlFor="contact-browser">{t("browser")}</label><input id="contact-browser" name="browser" placeholder={t("browserPlaceholder")} value={fields.browser} maxLength={contactLimits.browser} onChange={event => updateField("browser", event.target.value)} /></div>
          <div className="kc-field"><label htmlFor="contact-steps">{t("steps")}</label><textarea id="contact-steps" name="steps" value={fields.steps} rows={3} maxLength={contactLimits.steps} onChange={event => updateField("steps", event.target.value)} /></div>
          <div className="kc-pair"><div className="kc-field"><label htmlFor="contact-expected">{t("expected")}</label><textarea id="contact-expected" name="expected" value={fields.expected} rows={3} maxLength={contactLimits.expected} onChange={event => updateField("expected", event.target.value)} /></div><div className="kc-field"><label htmlFor="contact-actual">{t("actual")}</label><textarea id="contact-actual" name="actual" value={fields.actual} rows={3} maxLength={contactLimits.actual} onChange={event => updateField("actual", event.target.value)} /></div></div>
        </fieldset>}
        <div className="kc-trap" aria-hidden="true"><label htmlFor="contact-website">{t("trap")}</label><input id="contact-website" name="website" value={fields.website} maxLength={contactLimits.website} autoComplete="off" tabIndex={-1} onChange={event => updateField("website", event.target.value)} /></div>
        <p id="contact-privacy" className="kc-hint">{t.rich("privacy", { privacy: chunks => <Link href={sitePath("/privacy")}>{chunks}</Link> })}</p>
        {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a website button drawn by the landing page's .ka-button, not an app Button */}
        <button className="ka-button kc-send" type="submit" disabled={availability !== "ready" || status === "pending" || status === "success"}>{status === "pending" ? t("sending") : status === "success" ? t("submitted") : t("send")}<ArrowRightIcon /></button>
      </fieldset>
      {status === "error" && <p className="kc-result" role="alert">{error}</p>}
    </form>
    <aside className="kc-fallback" aria-labelledby="contact-github-title">
      <h3 id="contact-github-title">{t("githubTitle")}</h3><p>{t.rich("githubBody", { issues: chunks => <a href="https://github.com/MedLines/keepall/issues" target="_blank" rel="noreferrer">{chunks}</a> })}</p>
      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- a website button drawn by the landing page's .ka-button, not an app Button */}
      <div className="kc-actions"><button className="ka-button" type="button" onClick={copyReport}>{t("copyReport")}</button><a className="ka-button" href={longReport ? "https://github.com/MedLines/keepall/issues/new" : githubUrl.href} target="_blank" rel="noreferrer">{longReport ? t("openIssue") : t("openDraft")} <ArrowRightIcon /></a></div>
      {longReport && <p className="kc-hint">{t("reportTooLong")}</p>}
      <p role="status" className="kc-hint">{copyStatus}</p>
      <details open={showReport} onToggle={event => setShowReport(event.currentTarget.open)}><summary>{t("reviewReport")}</summary>{showReportLanguage && <p className="kc-hint">{t("reportLanguage")}</p>}<textarea ref={reportRef} aria-label={t("reportLabel")} value={report} readOnly rows={8} /></details>
    </aside>
  </div>;
}
