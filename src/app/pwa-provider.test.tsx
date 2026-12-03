import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
// Each test imports a fresh provider, because it reads NODE_ENV when the module loads. This import loads the
// module graph once while the file loads, outside every test's timeout; the fresh copies reuse its transforms.
import "./pwa-provider";

const { getClientOriginDeploymentPolicy, requestPersistentStorage } = vi.hoisted(() => ({
  getClientOriginDeploymentPolicy: vi.fn(),
  requestPersistentStorage: vi.fn().mockResolvedValue("granted"),
}));

vi.mock("@/pwa/origin-policy-client", () => ({
  getClientOriginDeploymentPolicy,
}));

vi.mock("@/pwa/persistent-storage", () => ({
  requestPersistentStorage,
}));

vi.mock("@/pwa/connectivity", () => ({
  probeNetworkReachable: vi.fn().mockResolvedValue(true),
}));

describe("PwaProvider", () => {
  const register = vi.fn().mockResolvedValue({
    waiting: null,
    addEventListener: vi.fn(),
  });

  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("NODE_ENV", "production");
    register.mockClear();
    requestPersistentStorage.mockClear();
    getClientOriginDeploymentPolicy.mockReset();

    vi.stubGlobal("navigator", {
      onLine: true,
      serviceWorker: {
        register,
        getRegistrations: vi.fn().mockResolvedValue([]),
        controller: null,
        addEventListener: vi.fn(),
      },
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  test("registers SW and requests persistence after policy resolves", async () => {
    getClientOriginDeploymentPolicy.mockReturnValue({
      canonicalOrigin: "https://keepall.app",
      registerServiceWorker: true,
      requestPersistentStorage: true,
      showNonCanonicalWarning: false,
      showMissingConfigurationWarning: false,
    });

    const { PwaProvider } = await import("./pwa-provider");
    render(
      <PwaProvider>
        <p>Library</p>
      </PwaProvider>,
    );

    expect(screen.queryByTestId("non-canonical-origin-warning")).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("missing-origin-configuration-warning"),
    ).not.toBeInTheDocument();

    await waitFor(() => {
      expect(register).toHaveBeenCalledWith("/sw.js", {
        scope: "/",
        type: "classic",
      });
      expect(requestPersistentStorage).toHaveBeenCalledOnce();
    });
  });

  test("shows warning and skips SW registration on non-canonical origins", async () => {
    getClientOriginDeploymentPolicy.mockReturnValue({
      canonicalOrigin: "https://keepall.app",
      registerServiceWorker: false,
      requestPersistentStorage: false,
      showNonCanonicalWarning: true,
      showMissingConfigurationWarning: false,
    });

    const { PwaProvider } = await import("./pwa-provider");
    render(
      <PwaProvider>
        <p>Library</p>
      </PwaProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("non-canonical-origin-warning"),
      ).toHaveTextContent(/not your real Keepall library/i);
    });
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "https://keepall.app",
    );

    await waitFor(() => {
      expect(register).not.toHaveBeenCalled();
      expect(requestPersistentStorage).not.toHaveBeenCalled();
    });
  });

  test("shows configuration warning when canonical env is missing", async () => {
    getClientOriginDeploymentPolicy.mockReturnValue({
      canonicalOrigin: null,
      registerServiceWorker: false,
      requestPersistentStorage: false,
      showNonCanonicalWarning: false,
      showMissingConfigurationWarning: true,
    });

    const { PwaProvider } = await import("./pwa-provider");
    render(
      <PwaProvider>
        <p>Library</p>
      </PwaProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("missing-origin-configuration-warning"),
      ).toHaveTextContent(/NEXT_PUBLIC_KEEPALL_ORIGIN/i);
    });

    await waitFor(() => {
      expect(register).not.toHaveBeenCalled();
      expect(requestPersistentStorage).not.toHaveBeenCalled();
    });
  });

  test("unregisters leftover service workers in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const unregister = vi.fn().mockResolvedValue(true);
    const getRegistrations = vi.fn().mockResolvedValue([{ unregister }]);
    vi.stubGlobal("navigator", {
      onLine: true,
      serviceWorker: {
        register,
        getRegistrations,
        controller: null,
        addEventListener: vi.fn(),
      },
    });
    getClientOriginDeploymentPolicy.mockReturnValue({
      canonicalOrigin: "https://keepall.app",
      registerServiceWorker: true,
      requestPersistentStorage: true,
      showNonCanonicalWarning: false,
      showMissingConfigurationWarning: false,
    });

    const { PwaProvider } = await import("./pwa-provider");
    render(
      <PwaProvider>
        <p>Library</p>
      </PwaProvider>,
    );

    await waitFor(() => {
      expect(getRegistrations).toHaveBeenCalled();
      expect(unregister).toHaveBeenCalled();
    });
    expect(register).not.toHaveBeenCalled();
  });
});
