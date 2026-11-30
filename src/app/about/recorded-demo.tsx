"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "@/i18n/use-translations";
import { FullScreenIcon, PauseIcon, PlayIcon } from "@/components/ui/icons";

export function RecordedDemo({ active, name, src, poster, onComplete }: { active: boolean; name: string; src: string; poster: ReactNode; onComplete?: () => void }) {
  const t = useTranslations("AboutRecordedDemo");
  const video = useRef<HTMLVideoElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const visible = useRef(false);
  const manuallyPaused = useRef(false);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "paused" | "ended">("idle");
  const [error, setError] = useState(false);
  const [hasFrame, setHasFrame] = useState(false);
  const [progress, setProgress] = useState({ value: 0, reset: false });
  const playing = state === "playing";

  useEffect(() => {
    const element = video.current;
    const frame = container.current;
    if (!element || !frame) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    manuallyPaused.current = false;
    if (active) element.currentTime = 0;
    const syncPlayback = () => {
      if (!active || !visible.current || document.hidden) {
        element.pause();
        return;
      }
      if (preference.matches || manuallyPaused.current) return;
      void element.play().catch(() => {
        // Autoplay can be blocked by browser settings; the play control stays available.
      });
    };
    const onMotionPreferenceChange = () => {
      if (preference.matches) element.pause();
      else syncPlayback();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting && entry.intersectionRatio >= .35;
      void syncPlayback();
    }, { threshold: .35 });
    observer.observe(frame);
    document.addEventListener("visibilitychange", syncPlayback);
    if (preference.addEventListener) preference.addEventListener("change", onMotionPreferenceChange);
    else preference.addListener(onMotionPreferenceChange);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      if (preference.removeEventListener) preference.removeEventListener("change", onMotionPreferenceChange);
      else preference.removeListener(onMotionPreferenceChange);
      element.pause();
    };
  }, [active]);

  async function togglePlayback() {
    const element = video.current;
    if (!element || state === "loading") return;
    if (playing) {
      manuallyPaused.current = true;
      element.pause();
      return;
    }
    manuallyPaused.current = false;
    setError(false);
    setState("loading");
    if (element.ended) element.currentTime = 0;
    try {
      await element.play();
      // A different gallery view may have been selected while the clip loaded.
      if (element.closest("[inert]")) element.pause();
    } catch {
      setState("idle");
      setError(true);
    }
  }

  const action = playing ? "pause" : state === "ended" ? "replay" : state === "paused" ? "resume" : "play";
  return <div ref={container} className="ka-recording" data-playing={playing}>
    {poster}
    {/* eslint-disable-next-line shadcn/no-inline-styles -- Hides the video until its first frame decodes. */}
    <video ref={video} className="ka-recording-video" style={{ opacity: hasFrame ? 1 : 0 }} width={1440} height={860} preload="none" muted playsInline aria-label={t("videoLabel", { name })} onLoadedData={() => setHasFrame(true)} onPlaying={() => setState("playing")} onPause={() => { if (!video.current?.ended) setState("paused"); }} onEnded={() => {
      setState("ended");
      if (active && visible.current && !document.hidden && !manuallyPaused.current &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches && !container.current?.querySelector(":focus-visible")) onComplete?.();
    }} onTimeUpdate={() => {
      const element = video.current;
      if (element?.duration) {
        const value = element.currentTime / element.duration;
        setProgress(previous => ({ value, reset: value < previous.value }));
      }
    }}>
      <source src={`${src}.webm`} type="video/webm" />
      <source src={`${src}.mp4`} type="video/mp4" />
    </video>
    <div className="ka-recording-controls">
      {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
      <button type="button" className="ui-control ui-primary" onClick={togglePlayback} aria-busy={state === "loading"} aria-label={t("actionLabel", { action, name })}>
        {playing ? <PauseIcon /> : <PlayIcon />}
        {state === "loading" ? t("loading") : t("action", { action })}
      </button>
      <span className="ka-recording-caption">{error ? t("loadFailed") : t("recorded")}</span>
      <a className="ka-recording-expand ui-control" href={`${src}.mp4`} target="_blank" rel="noreferrer" aria-label={t("openFullSize", { name })} onClick={() => { manuallyPaused.current = true; video.current?.pause(); }}><FullScreenIcon /></a>
    </div>
    {/* eslint-disable-next-line shadcn/no-inline-styles -- Progress follows playback; reset skips the transition. */}
    <div className="ka-recording-progress" aria-hidden="true"><span style={{ transform: `scaleX(${progress.value})`, transitionDuration: progress.reset ? "0ms" : undefined }} /></div>
  </div>;
}
