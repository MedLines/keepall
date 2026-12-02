import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Add01Icon as Add01, AllBookmarkIcon as AllBookmark, ArrowDown01Icon as ArrowDown01,
  Cancel01Icon as Cancel01, Archive01Icon as Archive01,
  Folder01Icon as Folder01, GridViewIcon as GridView, FilterIcon as Filter,
  Image01Icon as Image01, ImagesIcon as Images, InboxIcon as Inbox, Layers01Icon as Layers01,
  Link04Icon as Link04, ListViewIcon as ListView, MoreVerticalIcon as MoreVertical,
  Note01Icon as Note01, Search01Icon as Search01, SidebarLeft01Icon as SidebarLeft01,
  Pdf01Icon as Pdf01,
  Sorting01Icon as Sorting01,
  Target02Icon as Target02,
  Moon02Icon as Moon02, Sun03Icon as Sun03, Tag01Icon as Tag01,
  Edit02Icon as Edit02, Delete02Icon as Delete02, PinIcon as Pin,
  ArrowLeft01Icon as ArrowLeft01, ArrowRight01Icon as ArrowRight01,
  FullScreenIcon as FullScreen, Video01Icon as Video01, PlayIcon as Play, PauseIcon as Pause, EyeIcon as Eye,
  CheckmarkCircle02Icon as CheckmarkCircle02, CircleIcon as Circle, Tick02Icon as Tick02,
  Settings02Icon as Settings02, HelpCircleIcon as HelpCircle,
  KeyboardIcon as Keyboard, TextFontIcon as TextFont, SourceCodeIcon as SourceCode,
  RefreshIcon as Refresh, Undo02Icon as Undo02, BotIcon as Bot,
  ColorsIcon as Colors, Copy01Icon as Copy01, ScanTextIcon as ScanText,
  ComputerIcon as Computer, WifiOff01Icon as WifiOff,
  Globe02Icon as Globe, Clock01Icon as Clock,
  Download01Icon as Download, Upload01Icon as Upload,
  Txt01Icon as Txt01, ArrowUpRight01Icon as ArrowUpRight01,
  LayoutThreeColumnIcon as LayoutThreeColumn,
  VolumeHighIcon as VolumeHigh, VolumeOffIcon as VolumeOff, MinimizeScreenIcon as MinimizeScreen,
  GoBackward10SecIcon as GoBackward10Sec, GoForward10SecIcon as GoForward10Sec,
} from "@hugeicons/core-free-icons";

// Same folded file outline as PDF and TXT; the installed icon set has no MD file glyph.
const MarkdownFile: IconSvgElement = [Txt01[0], ["path", {
  d: "M4 22V16L7 19.5L10 16V22M14 16H16C18.2 16 20 17.35 20 19C20 20.65 18.2 22 16 22H14V16Z",
  stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: "1.5", key: "md",
}]];

type IconProps = {
  className?: string;
  fill?: "none" | "currentColor";
  strokeWidth?: number;
  /**
   * The glyph points along the reading direction (back, forward, previous, next), so it mirrors in a
   * right-to-left layout. ArrowLeftIcon, ArrowRightIcon, PanelIcon and UndoIcon mirror by default; pass
   * false where a glyph must keep pointing the same physical way.
   */
  directional?: boolean;
};

/** Mirrors a glyph under <html dir="rtl">. A scale, not a rotation, so the glyph keeps its top and bottom. */
const MIRROR_IN_RTL = "rtl:-scale-x-100";

/** @import import { ColumnsIcon } from "@/components/ui/primitives/icons"; */
export function ColumnsIcon(props: IconProps) { return <ShellIcon icon={LayoutThreeColumn} {...props} />; }

/**
 * Horizontal ink width, in the glyph's 24-unit viewBox (stroke included), of glyphs much narrower than
 * the usual Hugeicons glyph, which reaches 1.25 from each side (21.5 wide). components.css reads it to
 * cancel the extra empty space beside the ink inside a text button.
 */
type GlyphInk = "7.5" | "13.5" | "15.5" | "17" | "17.5" | "19.5";

/**
 * All shell icons render a Hugeicons glyph at 18px, stroke 1.5, aria-hidden; size them with className.
 * `directional` glyphs mirror in right-to-left layouts.
 */
function ShellIcon({ icon, className = "", fill = "none", strokeWidth = 1.5, directional = false, ink }: IconProps & { icon: IconSvgElement; ink?: GlyphInk }) {
  return <HugeiconsIcon icon={icon} size={18} strokeWidth={strokeWidth} fill={fill} className={`shrink-0 ${directional ? `${MIRROR_IN_RTL} ` : ""}${className}`} data-glyph-ink={ink} aria-hidden="true" />;
}

/**
 * The animated Keepall mark; use it only for branding, never as an action icon.
 *
 * @import import { LogoIcon } from "@/components/ui/primitives/icons";
 */
export function LogoIcon({ className = "" }: IconProps) {
  return (
    <span className={`relative block shrink-0 ${className}`} aria-hidden="true">
      {/* eslint-disable @next/next/no-img-element -- transparent SVG layers keep the brand mark animated */}
      <img src="/icons/keepall-bottom.svg" alt="" className="keepall-logo-layer keepall-logo-bottom" draggable={false} />
      <img src="/icons/keepall-middle.svg" alt="" className="keepall-logo-layer" draggable={false} />
      <img src="/icons/keepall-top.svg" alt="" className="keepall-logo-layer keepall-logo-top" draggable={false} />
      {/* eslint-enable @next/next/no-img-element */}
    </span>
  );
}

/** @import import { LibraryIcon } from "@/components/ui/primitives/icons"; */
export function LibraryIcon(props: IconProps) { return <ShellIcon icon={AllBookmark} {...props} />; }
/** @import import { CollectionIcon } from "@/components/ui/primitives/icons"; */
export function CollectionIcon(props: IconProps) { return <ShellIcon icon={Folder01} {...props} />; }
/** @import import { LinkIcon } from "@/components/ui/primitives/icons"; */
export function LinkIcon(props: IconProps) { return <ShellIcon icon={Link04} ink="17.5" {...props} />; }
/** @import import { NoteIcon } from "@/components/ui/primitives/icons"; */
export function NoteIcon(props: IconProps) { return <ShellIcon icon={Note01} {...props} />; }
/** @import import { PdfIcon } from "@/components/ui/primitives/icons"; */
export function PdfIcon(props: IconProps) { return <ShellIcon icon={Pdf01} {...props} />; }
/** @import import { TextFileIcon } from "@/components/ui/primitives/icons"; */
export function TextFileIcon(props: IconProps) { return <ShellIcon icon={Txt01} {...props} />; }
/** @import import { MarkdownFileIcon } from "@/components/ui/primitives/icons"; */
export function MarkdownFileIcon(props: IconProps) { return <ShellIcon icon={MarkdownFile} {...props} />; }
/** @import import { ExternalLinkIcon } from "@/components/ui/primitives/icons"; */
export function ExternalLinkIcon(props: IconProps) { return <ShellIcon icon={ArrowUpRight01} {...props} />; }
/** @import import { ImageIcon } from "@/components/ui/primitives/icons"; */
export function ImageIcon(props: IconProps) { return <ShellIcon icon={Image01} {...props} />; }
/** @import import { ImagesIcon } from "@/components/ui/primitives/icons"; */
export function ImagesIcon(props: IconProps) { return <ShellIcon icon={Images} {...props} />; }
/** @import import { VideoIcon } from "@/components/ui/primitives/icons"; */
export function VideoIcon(props: IconProps) { return <ShellIcon icon={Video01} {...props} />; }
/** @import import { PlayIcon } from "@/components/ui/primitives/icons"; */
export function PlayIcon(props: IconProps) { return <ShellIcon icon={Play} {...props} />; }
/** @import import { PauseIcon } from "@/components/ui/primitives/icons"; */
export function PauseIcon(props: IconProps) { return <ShellIcon icon={Pause} {...props} />; }
/** @import import { VolumeIcon } from "@/components/ui/primitives/icons"; */
export function VolumeIcon(props: IconProps) { return <ShellIcon icon={VolumeHigh} {...props} />; }
/** @import import { MuteIcon } from "@/components/ui/primitives/icons"; */
export function MuteIcon(props: IconProps) { return <ShellIcon icon={VolumeOff} {...props} />; }
/** @import import { ExitFullScreenIcon } from "@/components/ui/primitives/icons"; */
export function ExitFullScreenIcon(props: IconProps) { return <ShellIcon icon={MinimizeScreen} {...props} />; }
/** @import import { RewindIcon } from "@/components/ui/primitives/icons"; */
export function RewindIcon(props: IconProps) { return <ShellIcon icon={GoBackward10Sec} {...props} />; }
/** @import import { ForwardIcon } from "@/components/ui/primitives/icons"; */
export function ForwardIcon(props: IconProps) { return <ShellIcon icon={GoForward10Sec} {...props} />; }
/** @import import { KeyboardIcon } from "@/components/ui/primitives/icons"; */
export function KeyboardIcon(props: IconProps) { return <ShellIcon icon={Keyboard} {...props} />; }
/** @import import { BackupIcon } from "@/components/ui/primitives/icons"; */
export function BackupIcon(props: IconProps) { return <ShellIcon icon={Archive01} {...props} />; }
/** @import import { SettingsIcon } from "@/components/ui/primitives/icons"; */
export function SettingsIcon(props: IconProps) { return <ShellIcon icon={Settings02} {...props} />; }
/** @import import { HelpIcon } from "@/components/ui/primitives/icons"; */
export function HelpIcon(props: IconProps) { return <ShellIcon icon={HelpCircle} {...props} />; }
/** @import import { CloseIcon } from "@/components/ui/primitives/icons"; */
export function CloseIcon(props: IconProps) { return <ShellIcon icon={Cancel01} {...props} />; }
/** @import import { SearchIcon } from "@/components/ui/primitives/icons"; */
export function SearchIcon(props: IconProps) { return <ShellIcon icon={Search01} {...props} />; }
/** @import import { PanelIcon } from "@/components/ui/primitives/icons"; */
export function PanelIcon(props: IconProps) { return <ShellIcon icon={SidebarLeft01} directional {...props} />; }
/** @import import { GridIcon } from "@/components/ui/primitives/icons"; */
export function GridIcon(props: IconProps) { return <ShellIcon icon={GridView} {...props} />; }
/** @import import { ListIcon } from "@/components/ui/primitives/icons"; */
export function ListIcon(props: IconProps) { return <ShellIcon icon={ListView} {...props} />; }
/** @import import { LayersIcon } from "@/components/ui/primitives/icons"; */
export function LayersIcon(props: IconProps) { return <ShellIcon icon={Layers01} {...props} />; }
/** @import import { FilterIcon } from "@/components/ui/primitives/icons"; */
export function FilterIcon(props: IconProps) { return <ShellIcon icon={Filter} {...props} />; }
/** @import import { ChevronDownIcon } from "@/components/ui/primitives/icons"; */
export function ChevronDownIcon(props: IconProps) { return <ShellIcon icon={ArrowDown01} ink="13.5" {...props} />; }
/** @import import { CheckIcon } from "@/components/ui/primitives/icons"; */
// Tick02 spans x 5–19, so its ink is 14 plus the stroke: 15.5 at the usual 1.5, 17 at the bold 3 of confirm buttons.
export function CheckIcon(props: IconProps) { return <ShellIcon icon={Tick02} ink={props.strokeWidth === 3 ? "17" : "15.5"} {...props} />; }
/** @import import { SortDescIcon } from "@/components/ui/primitives/icons"; */
export function SortDescIcon(props: IconProps) { return <ShellIcon icon={Sorting01} ink="19.5" {...props} />; }
/** @import import { SortAscIcon } from "@/components/ui/primitives/icons"; */
export function SortAscIcon({ className = "", ...props }: IconProps) { return <ShellIcon icon={Sorting01} ink="19.5" {...props} className={`-scale-y-100 ${className}`} />; }
/** @import import { RelevanceIcon } from "@/components/ui/primitives/icons"; */
export function RelevanceIcon(props: IconProps) { return <ShellIcon icon={Target02} {...props} />; }
/** @import import { PlusIcon } from "@/components/ui/primitives/icons"; */
export function PlusIcon(props: IconProps) { return <ShellIcon icon={Add01} ink="15.5" {...props} />; }
/** @import import { InboxIcon } from "@/components/ui/primitives/icons"; */
export function InboxIcon(props: IconProps) { return <ShellIcon icon={Inbox} {...props} />; }
/** @import import { HashIcon } from "@/components/ui/primitives/icons"; */
export function HashIcon(props: IconProps) { return <ShellIcon icon={Tag01} {...props} />; }
/** @import import { MoreIcon } from "@/components/ui/primitives/icons"; */
export function MoreIcon(props: IconProps) { return <ShellIcon icon={MoreVertical} {...props} />; }
/** @import import { EditIcon } from "@/components/ui/primitives/icons"; */
export function EditIcon(props: IconProps) { return <ShellIcon icon={Edit02} {...props} />; }
/** @import import { EyeIcon } from "@/components/ui/primitives/icons"; */
export function EyeIcon(props: IconProps) { return <ShellIcon icon={Eye} {...props} />; }
/** @import import { RefreshIcon } from "@/components/ui/primitives/icons"; */
export function RefreshIcon(props: IconProps) { return <ShellIcon icon={Refresh} {...props} />; }
/** @import import { PaletteIcon } from "@/components/ui/primitives/icons"; */
export function PaletteIcon(props: IconProps) { return <ShellIcon icon={Colors} {...props} />; }
/** @import import { CopyIcon } from "@/components/ui/primitives/icons"; */
export function CopyIcon(props: IconProps) { return <ShellIcon icon={Copy01} {...props} />; }
/** @import import { OcrIcon } from "@/components/ui/primitives/icons"; */
export function OcrIcon(props: IconProps) { return <ShellIcon icon={ScanText} {...props} />; }
/** @import import { DeviceIcon } from "@/components/ui/primitives/icons"; */
export function DeviceIcon(props: IconProps) { return <ShellIcon icon={Computer} {...props} />; }
/** @import import { OfflineIcon } from "@/components/ui/primitives/icons"; */
export function OfflineIcon(props: IconProps) { return <ShellIcon icon={WifiOff} {...props} />; }
/** @import import { InternetIcon } from "@/components/ui/primitives/icons"; */
export function InternetIcon(props: IconProps) { return <ShellIcon icon={Globe} {...props} />; }
/** @import import { ClockIcon } from "@/components/ui/primitives/icons"; */
export function ClockIcon(props: IconProps) { return <ShellIcon icon={Clock} {...props} />; }
/** @import import { DownloadIcon } from "@/components/ui/primitives/icons"; */
export function DownloadIcon(props: IconProps) { return <ShellIcon icon={Download} {...props} />; }
/** @import import { UploadIcon } from "@/components/ui/primitives/icons"; */
export function UploadIcon(props: IconProps) { return <ShellIcon icon={Upload} {...props} />; }
/** @import import { DeleteIcon } from "@/components/ui/primitives/icons"; */
export function DeleteIcon(props: IconProps) { return <ShellIcon icon={Delete02} {...props} />; }
/** @import import { PinIcon } from "@/components/ui/primitives/icons"; */
export function PinIcon(props: IconProps) { return <ShellIcon icon={Pin} {...props} />; }
/** Connected AI agents. @import import { AgentIcon } from "@/components/ui/primitives/icons"; */
export function AgentIcon(props: IconProps) { return <ShellIcon icon={Bot} {...props} />; }
/** @import import { UndoIcon } from "@/components/ui/primitives/icons"; */
export function UndoIcon(props: IconProps) { return <ShellIcon icon={Undo02} directional {...props} />; }
/** @import import { ArrowLeftIcon } from "@/components/ui/primitives/icons"; */
export function ArrowLeftIcon(props: IconProps) { return <ShellIcon icon={ArrowLeft01} directional ink="7.5" {...props} />; }
/** @import import { ArrowRightIcon } from "@/components/ui/primitives/icons"; */
export function ArrowRightIcon(props: IconProps) { return <ShellIcon icon={ArrowRight01} directional ink="7.5" {...props} />; }
/** @import import { FullScreenIcon } from "@/components/ui/primitives/icons"; */
export function FullScreenIcon(props: IconProps) { return <ShellIcon icon={FullScreen} {...props} />; }
/** @import import { SelectionEmptyIcon } from "@/components/ui/primitives/icons"; */
export function SelectionEmptyIcon(props: IconProps) { return <ShellIcon icon={Circle} {...props} />; }
/** @import import { SelectionCheckedIcon } from "@/components/ui/primitives/icons"; */
export function SelectionCheckedIcon(props: IconProps) { return <ShellIcon icon={CheckmarkCircle02} {...props} />; }
/** @import import { LightThemeIcon } from "@/components/ui/primitives/icons"; */
export function LightThemeIcon(props: IconProps) { return <ShellIcon icon={Sun03} {...props} />; }
/** @import import { DarkThemeIcon } from "@/components/ui/primitives/icons"; */
export function DarkThemeIcon(props: IconProps) { return <ShellIcon icon={Moon02} {...props} />; }

/** @import import { PlainTextIcon } from "@/components/ui/primitives/icons"; */
export function PlainTextIcon(props: IconProps) { return <ShellIcon icon={TextFont} {...props} />; }
/** @import import { MarkdownIcon } from "@/components/ui/primitives/icons"; */
export function MarkdownIcon(props: IconProps) { return <ShellIcon icon={SourceCode} {...props} />; }
