// Interface text lives in _locales/<lang>/messages.json; see "Interface text" in README.md.
const msg = (key, ...subs) => chrome.i18n.getMessage(key, subs.map(String)) || key;
const uiLanguage = chrome.i18n.getUILanguage();
const uiLocale = uiLanguage.split("-")[0] === msg("languageTag") ? uiLanguage : msg("languageTag");
const uiDir = uiLocale === uiLanguage ? chrome.i18n.getMessage("@@bidi_dir") || "ltr" : "ltr";

// options.html keeps its English in the markup; these attributes name the message that replaces it.
function richText(text) {
  // Messages may wrap words in <strong> or <code>; nothing else becomes markup.
  const parts = text.split(/<(strong|code)>(.*?)<\/\1>/);
  return parts.flatMap((part, index) => {
    if (index % 3 === 0) return part ? [part] : [];
    if (index % 3 === 2) return [];
    const element = document.createElement(part);
    element.textContent = parts[index + 1];
    return [element];
  });
}
document.documentElement.lang = msg("languageTag");
document.documentElement.dir = uiDir;
for (const element of document.querySelectorAll("[data-i18n]")) element.textContent = msg(element.dataset.i18n);
for (const element of document.querySelectorAll("[data-i18n-html]")) element.replaceChildren(...richText(msg(element.dataset.i18nHtml)));
for (const attribute of ["title", "aria-label", "alt"]) {
  for (const element of document.querySelectorAll(`[data-i18n-${attribute}]`)) {
    element.setAttribute(attribute, msg(element.getAttribute(`data-i18n-${attribute}`)));
  }
}

const form = document.querySelector("#settings");
const input = document.querySelector("#origin");
const status = document.querySelector("#status");
const libraryLink = document.querySelector("#library-link");
const imageAccessEnable = document.querySelector("#image-access-enable");
const imageAccessManage = document.querySelector("#image-access-manage");
const imageAccessDefault = document.querySelector("#image-access-default");
const imageAccessBadge = document.querySelector("#image-access-badge");
const imageAccessStatus = document.querySelector("#image-access-status");
const PRODUCTION_ORIGIN = "https://www.keepall.app";
const libraryAccessRestore = document.querySelector("#library-access-restore");
const libraryAccessStatus = document.querySelector("#library-access-status");
const destination = document.querySelector("#library-destination");
const connectionStatus = document.querySelector("#connection-status");
const connectionCheck = document.querySelector("#connection-check");
let savedOrigin = PRODUCTION_ORIGIN;
let connectionRevision = 0;
let restoringLibraryAccess = false;

function normalizeOrigin(origin) {
  return typeof origin === "string" && /^http:\/\/localhost:\d{2,5}$/.test(origin) ? origin : PRODUCTION_ORIGIN;
}

function setDestination(origin) {
  savedOrigin = normalizeOrigin(origin);
  destination.textContent = savedOrigin === PRODUCTION_ORIGIN ? "keepall.app" : msg("optionsLocalLibraryDestination", savedOrigin);
  libraryLink.href = `${savedOrigin}/`;
  connectionRevision++;
  connectionStatus.textContent = msg("optionsConnectionNotChecked");
  connectionStatus.dataset.state = "idle";
  connectionCheck.removeAttribute("aria-disabled");
  connectionCheck.textContent = msg("optionsConnectionCheck");
}

async function checkConnection() {
  const revision = ++connectionRevision;
  connectionCheck.setAttribute("aria-disabled", "true");
  connectionStatus.textContent = msg("optionsConnectionChecking");
  connectionStatus.dataset.state = "checking";
  try {
    const result = await chrome.runtime.sendMessage({ type: "check-connection" });
    if (revision !== connectionRevision) return;
    if (result?.origin && result.origin !== savedOrigin) return;
    connectionStatus.dataset.state = result?.success ? "success" : "error";
    connectionStatus.textContent = result?.success ? msg("optionsConnectionConnected") : result?.reason === "access"
      ? msg("optionsConnectionNoAccess")
      : savedOrigin === PRODUCTION_ORIGIN ? msg("optionsConnectionUnreachable")
        : msg("optionsConnectionLocalUnreachable");
    connectionCheck.textContent = msg(result?.success ? "optionsConnectionCheckAgain" : "optionsConnectionTryAgain");
    await refreshLibraryAccess();
  } catch {
    if (revision !== connectionRevision) return;
    connectionStatus.textContent = msg("optionsConnectionFailed");
    connectionStatus.dataset.state = "error";
    connectionCheck.textContent = msg("optionsConnectionTryAgain");
  } finally {
    if (revision === connectionRevision) connectionCheck.removeAttribute("aria-disabled");
  }
}
connectionCheck.addEventListener("click", () => {
  if (connectionCheck.getAttribute("aria-disabled") === "true") return;
  void checkConnection();
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.origin) {
    setDestination(changes.origin.newValue);
    void refreshLibraryAccess();
  }
});
const ALL_IMAGE_HOSTS = { origins: ["*://*/*"] };
const LEGACY_IMAGE_HOSTS = { origins: ["https://*/*", "http://*/*"] };
const shortcutValue = document.querySelector("#shortcut-value");
const shortcutState = document.querySelector("#shortcut-state");
const shortcutChange = document.querySelector("#shortcut-change");
const focusShortcutValue = document.querySelector("#focus-shortcut-value");
const focusShortcutState = document.querySelector("#focus-shortcut-state");
const shortcutError = document.querySelector("#shortcut-error");
let shortcutRefresh = 0;

async function refreshShortcut() {
  const refresh = ++shortcutRefresh;
  try {
    const commands = await chrome.commands.getAll();
    if (refresh !== shortcutRefresh) return;
    const shortcut = commands.find((command) => command.name === "open-editor")?.shortcut?.trim() ?? "";
    shortcutValue.textContent = shortcut;
    shortcutValue.hidden = !shortcut;
    shortcutState.hidden = Boolean(shortcut);
    shortcutState.textContent = shortcut ? "" : msg("optionsShortcutNone");
    const focusShortcut = commands.find((command) => command.name === "focus-notification")?.shortcut?.trim() ?? "";
    focusShortcutValue.textContent = focusShortcut;
    focusShortcutValue.hidden = !focusShortcut;
    focusShortcutState.hidden = Boolean(focusShortcut);
    focusShortcutState.textContent = focusShortcut ? "" : msg("optionsShortcutNone");
  } catch {
    if (refresh !== shortcutRefresh) return;
    shortcutValue.hidden = true;
    shortcutValue.textContent = "";
    shortcutState.hidden = false;
    shortcutState.textContent = msg("optionsShortcutUnavailable");
    focusShortcutValue.hidden = true;
    focusShortcutValue.textContent = "";
    focusShortcutState.hidden = false;
    focusShortcutState.textContent = msg("optionsShortcutUnavailable");
  }
}

shortcutChange.addEventListener("click", async () => {
  shortcutError.hidden = true;
  shortcutChange.disabled = true;
  try {
    await chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
  } catch {
    shortcutError.textContent = msg("optionsShortcutOpenFailed");
    shortcutError.hidden = false;
  } finally {
    shortcutChange.disabled = false;
  }
});
void refreshShortcut();
window.addEventListener("focus", () => { void refreshShortcut(); });
chrome.tabs.onActivated.addListener(() => { void refreshShortcut(); });
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") void refreshShortcut();
});

async function hasAllWebsiteAccess() {
  const [current, legacy] = await Promise.all([
    chrome.permissions.contains(ALL_IMAGE_HOSTS),
    chrome.permissions.contains(LEGACY_IMAGE_HOSTS),
  ]);
  return current || legacy;
}

async function resetCaptureBridge() {
  const contexts = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"] });
  if (contexts.length) await chrome.offscreen.closeDocument();
}

async function refreshLibraryAccess() {
  const origin = savedOrigin;
  const connected = await chrome.permissions.contains({ origins: [`${new URL(origin).protocol}//${new URL(origin).hostname}/*`] });
  if (origin !== savedOrigin || restoringLibraryAccess) return;
  if (connected && document.activeElement === libraryAccessRestore) connectionStatus.focus();
  libraryAccessRestore.hidden = connected;
  libraryAccessStatus.hidden = connected;
  libraryAccessStatus.textContent = connected ? "" : msg("optionsLibraryAccessLost");
  libraryAccessStatus.dataset.state = connected ? "success" : "error";
  libraryAccessRestore.disabled = false;
  if (!connected) {
    connectionRevision++;
    connectionStatus.textContent = msg("optionsConnectionNoAccess");
    connectionStatus.dataset.state = "access";
    connectionCheck.removeAttribute("aria-disabled");
    connectionCheck.textContent = msg("optionsConnectionCheck");
  } else if (connectionStatus.dataset.state === "access") {
    setDestination(savedOrigin);
  }
}

async function restoreLibraryAccess() {
  restoringLibraryAccess = true;
  libraryAccessRestore.disabled = true;
  try {
    const granted = await chrome.permissions.request({ origins: [`*://${new URL(savedOrigin).hostname}/*`] });
    if (!granted) throw new Error(msg("optionsLibraryAccessDenied"));
    await resetCaptureBridge();
    await refreshLibraryAccess();
    await checkConnection();
  } catch (error) {
    libraryAccessStatus.hidden = false;
    libraryAccessStatus.textContent = error instanceof Error ? error.message : msg("optionsLibraryAccessRestoreFailed");
    libraryAccessStatus.dataset.state = "error";
  } finally {
    restoringLibraryAccess = false;
    await refreshLibraryAccess();
    libraryAccessRestore.disabled = false;
  }
}

libraryAccessRestore.addEventListener("click", () => { void restoreLibraryAccess(); });
void refreshLibraryAccess().catch(() => {
  libraryAccessRestore.hidden = false;
  libraryAccessStatus.hidden = false;
  libraryAccessStatus.textContent = msg("optionsLibraryAccessCheckFailed");
  libraryAccessStatus.dataset.state = "error";
});

async function refreshImageAccess() {
  const granted = await hasAllWebsiteAccess();
  if (granted && document.activeElement === imageAccessEnable) imageAccessStatus.focus();
  imageAccessEnable.disabled = granted;
  imageAccessEnable.textContent = msg(granted ? "optionsAllSitesEnabled" : "optionsAllSitesEnable");
  imageAccessDefault.textContent = msg(granted ? "optionsImageAccessManageBelow" : "optionsImageAccessDefault");
  imageAccessBadge.textContent = msg(granted ? "optionsImageAccessEnabled" : "optionsImageAccessOptional");
}

void refreshImageAccess().catch(() => {
  imageAccessDefault.textContent = msg("optionsImageAccessCheckFailed");
  imageAccessStatus.textContent = msg("optionsPermissionsReadFailed");
  imageAccessStatus.dataset.state = "error";
});

async function enableImageAccess() {
  imageAccessEnable.disabled = true;
  try {
    const granted = await chrome.permissions.request(ALL_IMAGE_HOSTS);
    imageAccessStatus.textContent = msg(granted ? "optionsAllSitesGranted" : "optionsAllSitesNotGranted");
    imageAccessStatus.dataset.state = granted ? "success" : "error";
  } catch (error) {
    imageAccessStatus.textContent = error instanceof Error ? error.message : msg("optionsAllSitesFailed");
    imageAccessStatus.dataset.state = "error";
  } finally {
    await refreshAccessState();
  }
}

async function refreshAccessState() {
  await Promise.all([refreshImageAccess(), refreshLibraryAccess()]).catch(() => {
    imageAccessStatus.textContent = msg("optionsPermissionsReload");
    imageAccessStatus.dataset.state = "error";
  });
}

imageAccessEnable.addEventListener("click", () => { void enableImageAccess(); });
imageAccessManage.addEventListener("click", () => {
  void chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` }).catch(() => {
    imageAccessStatus.textContent = msg("optionsManageAccessFallback");
    imageAccessStatus.dataset.state = "error";
  });
});
window.addEventListener("focus", () => { void refreshAccessState(); });
chrome.permissions.onAdded.addListener(() => { void refreshAccessState(); });
chrome.permissions.onRemoved.addListener(() => { void refreshAccessState(); });

chrome.storage.local.get("origin").then(({ origin }) => {
  input.value = origin === "https://keepall.app" ? PRODUCTION_ORIGIN : origin ?? PRODUCTION_ORIGIN;
  setDestination(input.value);
  if (normalizeOrigin(input.value) !== PRODUCTION_ORIGIN) document.querySelector("#developer-address").open = true;
  void refreshLibraryAccess();
  void checkConnection();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  let origin;
  try {
    const parsed = new URL(input.value);
    origin = parsed.origin === "https://keepall.app" ? PRODUCTION_ORIGIN : parsed.origin;
    if (parsed.href !== `${parsed.origin}/` ||
        (origin !== PRODUCTION_ORIGIN && !/^http:\/\/localhost:\d{2,5}$/.test(origin))) {
      throw new Error(msg("optionsOriginInvalid"));
    }
    await chrome.storage.local.set({ origin });
    input.value = origin;
    input.removeAttribute("aria-invalid");
    input.setAttribute("aria-describedby", "origin-hint");
    status.textContent = msg("optionsAddressSaved");
    status.dataset.state = "success";
    setDestination(origin);
  } catch (error) {
    status.textContent = error.message;
    status.dataset.state = "error";
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", "origin-hint status");
    input.focus();
  }
});


const themeInputs = [...document.querySelectorAll('input[name="theme"]')];
const themeStatus = document.querySelector("#theme-status");
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
let themePreference = "system";
let themeRevision = 0;
function applyTheme(preference) {
  themePreference = ["light", "dark"].includes(preference) ? preference : "system";
  document.documentElement.dataset.theme = themePreference === "system" ? (systemTheme.matches ? "dark" : "light") : themePreference;
  for (const input of themeInputs) input.checked = input.value === themePreference;
}
systemTheme.addEventListener("change", () => applyTheme(themePreference));
chrome.storage.local.get("theme").then(({ theme }) => {
  if (!themeRevision) applyTheme(theme);
}).catch(() => {
  themeStatus.textContent = msg("optionsThemeLoadFailed");
  themeStatus.dataset.state = "error";
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.theme) applyTheme(changes.theme.newValue);
});
for (const input of themeInputs) input.addEventListener("change", async () => {
  if (!input.checked) return;
  const previous = themePreference;
  const revision = ++themeRevision;
  applyTheme(input.value);
  themeStatus.textContent = "";
  try {
    await chrome.storage.local.set({ theme: input.value });
    if (revision !== themeRevision) return;
    themeStatus.textContent = msg("optionsThemeSaved");
    themeStatus.dataset.state = "success";
  } catch {
    if (revision !== themeRevision) return;
    applyTheme(previous);
    themeStatus.textContent = msg("optionsThemeSaveFailed");
    themeStatus.dataset.state = "error";
  }
});
