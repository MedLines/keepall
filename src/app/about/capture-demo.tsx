"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import { LayersIcon, ImageIcon, KeyboardIcon, LinkIcon, NoteIcon } from "@/components/ui/icons";
import { useTranslations } from "@/i18n/use-translations";
import { RecordedDemo } from "./recorded-demo";

const examples = [
  { id: "page", icon: LinkIcon },
  { id: "image", icon: ImageIcon },
  { id: "text", icon: NoteIcon },
  { id: "organize", icon: LayersIcon },
  { id: "notes", icon: KeyboardIcon },
] as const;

export function CaptureDemo() {
  const t = useTranslations("AboutCaptureDemo");
  const [selected, setSelected] = useState(0);
  const example = examples[selected].id;

  return <div className="ka-demo">
    <div className="ka-demo-topline">
      <div className="ka-demo-choices" role="group" aria-label={t("choicesLabel")}>
        {/* oxlint-disable-next-line design-system/no-rebuilt-primitives -- an About-page demo control drawn by the landing CSS, not an app Button */}
        {examples.map((item, index) => <button key={item.id} type="button" className="control-shape-none" aria-pressed={selected === index} onClick={() => setSelected(index)}><item.icon />{t(`examples.${item.id}.label`)}</button>)}
      </div>
    </div>
    <div className="ka-capture-videos" role="region" aria-label={t("videoRegion", { name: t(`examples.${example}.name`) })}>
      {examples.map((item, index) => <div key={item.id} className="ka-capture-video" inert={selected !== index} aria-hidden={selected !== index} style={{ "--demo-offset": `${index < selected ? -105 : 105}%` } as CSSProperties}>
        <RecordedDemo active={selected === index} name={t(`examples.${item.id}.name`)} src={`/marketing/capture-${item.id}-demo`} onComplete={() => setSelected(current => current === index ? (index + 1) % examples.length : current)} poster={<Image className="ka-capture-poster" src={`/marketing/capture-${item.id}-poster.webp`} alt={t("posterAlt", { name: t(`examples.${item.id}.name`) })} width={1000} height={800} sizes="(max-width: 800px) 90vw, 480px" />} />
      </div>)}
    </div>
    <div className="ka-demo-bottom"><div role="status"><strong>{t(`examples.${example}.instruction`)}</strong><span>{t(`examples.${example}.detail`)}</span></div></div>
  </div>;
}
