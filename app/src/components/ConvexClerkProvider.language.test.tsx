// @vitest-environment jsdom
//
// Sign-in speaks the app's language. Clerk is mocked, as in the other tests of
// it: the real one is fetched from Clerk's servers. The mock draws its sign-in
// window's title and button from the words it is handed, as Clerk does, and
// from its own English for any it isn't.
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { showLanguage } from "@/lib/i18n";

interface Words {
  signIn?: { start?: { title?: string } };
  formButtonPrimary?: string;
}

vi.mock("@clerk/clerk-react", () => ({
  useAuth: () => ({}),
  ClerkProvider: ({ localization, children }: { localization?: Words; children: ReactNode }) => (
    <>
      <div role="dialog">
        <h1>{localization?.signIn?.start?.title ?? "Sign in to {{applicationName}}"}</h1>
        <button>{localization?.formButtonPrimary ?? "Continue"}</button>
      </div>
      {children}
    </>
  ),
}));
vi.mock("convex/react-clerk", () => ({ ConvexProviderWithClerk: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("convex/react", () => ({ ConvexReactClient: class {} }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
const title = () => document.querySelector("h1")?.textContent;
const button = () => document.querySelector("button")?.textContent;

async function open() {
  vi.stubEnv("VITE_CONVEX_URL", "https://none.convex.cloud");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "pk_test_none");
  const { ConvexClerkProvider } = await import("./ConvexClerkProvider");
  const container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  await act(async () => root.render(<ConvexClerkProvider>app</ConvexClerkProvider>));
}
const speak = (language: "en-US" | "en-GB" | "es" | "fr") => act(() => showLanguage(language));
const browserSpeaks = (...languages: string[]) => vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);

beforeEach(() => {
  browserSpeaks("en-US");
});
afterEach(async () => {
  await act(async () => root.unmount());
  await showLanguage("en-US");
  document.body.innerHTML = "";
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("sign-in follows the app's language", () => {
  it("is in French when the app is, and changes when the language does", async () => {
    await speak("fr");
    await open();
    await vi.waitFor(() => expect(title()).toBe("Se connecter"));
    expect(button()).toBe("Continuer");
    expect(document.body.textContent).toContain("app");

    await speak("es");
    await vi.waitFor(() => expect(title()).toBe("Iniciar sesión"));
    expect(button()).toBe("Continuar");

    await speak("en-US");
    await vi.waitFor(() => expect(title()).toBe("Sign in to {{applicationName}}"));
    expect(button()).toBe("Continue");
  });

  // The same rule voice uses for the accent it listens for (ADR-126).
  it("is Spain's Spanish for a browser from Spain, and Latin America's for any other", async () => {
    browserSpeaks("en-US", "es-ES");
    await speak("es");
    await open();
    await vi.waitFor(() => expect(title()).toBe("Entrar"));

    browserSpeaks("es-AR");
    await speak("fr");
    await speak("es");
    await vi.waitFor(() => expect(title()).toBe("Iniciar sesión"));
  });

  it("in US English, hands Clerk nothing: its own words, as before", async () => {
    await open();
    expect(title()).toBe("Sign in to {{applicationName}}");
  });
});
