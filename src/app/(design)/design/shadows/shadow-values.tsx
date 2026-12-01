"use client";

import { useState, type CSSProperties } from "react";
import { ScrollPanel } from "@/components/ui/scroll-panel";
import { SegmentedControl } from "@/components/ui/segmented-control";

/** One shadow layer for people: each length already written with its unit, whether X and spread are zero, the CSS colour and its name ("Black 18%"). */
export type ShadowLayerSpec = {
  x: string; y: string; blur: string; spread: string; hasX: boolean; hasSpread: boolean; color: string; ink: string;
  /** The bare numbers, for the table, whose headers carry the unit. */
  numbers: { x: string; y: string; blur: string; spread: string };
};

export type ShadowValueLabels = {
  theme: string; light: string; dark: string; both: string; layer: string; layerNumbers: readonly string[];
  x: string; y: string; blur: string; spread: string; color: string;
  /** Table headers with the unit: "Y (px)". */
  headers: { x: string; y: string; blur: string; spread: string };
  /** Said under the table on phones, where the headers drop their unit. */
  lengthsInPx: string;
};

/** The colour as a small chip beside its name. The chip paints the colour itself, so it reads as faint as the shadow does. */
function ColorValue({ layer }: { layer: ShadowLayerSpec }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      {/* Inline style: a runtime value, this layer's colour as read from tokens.css. Custom properties pass shadcn/no-inline-styles outright. */}
      <span aria-hidden="true" className="size-4 shrink-0 rounded-control-xs border border-border-control bg-(--chip)" style={{ "--chip": layer.color } as CSSProperties} />
      <span>{layer.ink}</span>
    </span>
  );
}

/** Option A: each layer a nested card holding a grid of labelled values. */
function LayerCards({ layers, labels }: { layers: readonly ShadowLayerSpec[]; labels: ShadowValueLabels }) {
  return (
    <ol className="flex flex-col gap-3">
      {layers.map((layer, index) => {
        const cells = [
          layer.hasX ? { label: labels.x, value: layer.x } : null,
          { label: labels.y, value: layer.y },
          { label: labels.blur, value: layer.blur },
          layer.hasSpread ? { label: labels.spread, value: layer.spread } : null,
        ].filter((cell) => cell !== null);
        return (
          <li key={index} className="rounded-control-xl bg-bg-raised p-4">
            {layers.length > 1 ? <p className="mb-3 text-xs font-medium text-text-secondary">{labels.layerNumbers[index]}</p> : null}
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
              {cells.map((cell) => (
                <div key={cell.label}>
                  <dt className="text-xs text-text-secondary">{cell.label}</dt>
                  <dd className="mt-1 text-base tabular-nums">{cell.value}</dd>
                </div>
              ))}
              <div className="col-span-2 sm:col-span-3">
                <dt className="text-xs text-text-secondary">{labels.color}</dt>
                <dd className="mt-1 text-base tabular-nums"><ColorValue layer={layer} /></dd>
              </div>
            </dl>
          </li>
        );
      })}
    </ol>
  );
}

/** Option B: a table, one row per layer. */
function LayerTable({ layers, labels }: { layers: readonly ShadowLayerSpec[]; labels: ShadowValueLabels }) {
  const showX = layers.some((layer) => layer.hasX);
  const head = "px-2 pb-2 sm:px-3 text-xs font-medium whitespace-nowrap text-text-secondary";
  const cell = "px-2 py-3 sm:px-3 tabular-nums whitespace-nowrap";
  return (
    <div>
      {/* Scrolls sideways only if a narrow card still cannot fit every column. */}
      <ScrollPanel orientation="horizontal" className="-mx-1" viewportClassName="px-1">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border-control">
              <th scope="col" className={`${head} ps-0 text-start sm:ps-0`}>{labels.layer}</th>
              {showX ? <th scope="col" className={`${head} text-end`}><span className="sm:hidden">{labels.x}</span><span className="max-sm:hidden">{labels.headers.x}</span></th> : null}
              <th scope="col" className={`${head} text-end`}><span className="sm:hidden">{labels.y}</span><span className="max-sm:hidden">{labels.headers.y}</span></th>
              <th scope="col" className={`${head} text-end`}><span className="sm:hidden">{labels.blur}</span><span className="max-sm:hidden">{labels.headers.blur}</span></th>
              <th scope="col" className={`${head} text-end`}><span className="sm:hidden">{labels.spread}</span><span className="max-sm:hidden">{labels.headers.spread}</span></th>
              <th scope="col" className={`${head} pe-0 text-start sm:pe-0`}>{labels.color}</th>
            </tr>
          </thead>
          <tbody>
            {layers.map((layer, index) => (
              <tr key={index} className="border-b border-border-control last:border-b-0">
                <th scope="row" className={`${cell} ps-0 text-start sm:ps-0 font-normal`}>{index + 1}</th>
                {showX ? <td className={`${cell} text-end`}>{layer.numbers.x}</td> : null}
                <td className={`${cell} text-end`}>{layer.numbers.y}</td>
                <td className={`${cell} text-end`}>{layer.numbers.blur}</td>
                <td className={`${cell} text-end`}>{layer.numbers.spread}</td>
                <td className={`${cell} pe-0 sm:pe-0`}><ColorValue layer={layer} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollPanel>
      <p className="mt-2 text-xs text-text-secondary sm:hidden">{labels.lengthsInPx}</p>
    </div>
  );
}

/**
 * A shadow token's layers, one theme at a time. A Light / Dark switch appears only when the themes
 * differ. `variant` picks the layout under review: nested layer cards (a) or a table (b).
 */
export function ShadowValues({ light, dark, variant, labels }: { light: readonly ShadowLayerSpec[]; dark: readonly ShadowLayerSpec[]; variant: "a" | "b"; labels: ShadowValueLabels }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const same = JSON.stringify(light) === JSON.stringify(dark);
  const layers = same || theme === "light" ? light : dark;
  return (
    <div className="mt-4 flex flex-col gap-4">
      {same ? <p className="text-xs text-text-secondary">{labels.both}</p> : (
        <SegmentedControl
          label={labels.theme}
          value={theme}
          onChange={setTheme}
          className="w-48"
          choices={[{ value: "light", label: labels.light }, { value: "dark", label: labels.dark }]}
        />
      )}
      {variant === "a" ? <LayerCards layers={layers} labels={labels} /> : <LayerTable layers={layers} labels={labels} />}
    </div>
  );
}
