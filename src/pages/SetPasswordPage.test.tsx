import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { FunctionsHttpError } from "@supabase/supabase-js";
import da from "@/i18n/locales/da.json";
import { onboardingLinkExpiry } from "../../supabase/functions/_shared/onboarding-link";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));

import Login from "./Login";
import SetPasswordPage from "./SetPasswordPage";

async function openLink(status: number, error: string) {
  invoke.mockResolvedValue({
    data: null,
    error: new FunctionsHttpError(new Response(JSON.stringify({ error }), { status })),
  });
  window.history.replaceState(null, "", "/set-password?onboarding_token=abc");
  const i18n = createInstance();
  await i18n.init({ lng: "da", resources: { da: { translation: da } } });
  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={["/set-password"]}>
        <Routes>
          <Route path="/set-password" element={<SetPasswordPage />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: da.setPassword.confirmButton }));
}

afterEach(cleanup);

describe("set-password link", () => {
  it.each([[410, "token_expired"], [410, "token_used"], [404, "invalid_token"]])(
    "offers a new link for %s %s", async (status, error) => {
      await openLink(status, error);
      fireEvent.click(await screen.findByRole("button", { name: da.setPassword.requestNewLink }));
      expect(screen.getByRole("button", { name: da.login.sendResetLink })).toBeInTheDocument();
    });

  it("keeps the link retryable on a server error", async () => {
    await openLink(500, "link_failed");
    expect(await screen.findByText(da.setPassword.technicalError)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: da.setPassword.confirmButton })).toBeEnabled();
  });

  it("is valid for 7 days", () => {
    expect(onboardingLinkExpiry(new Date("2026-12-01T10:00:00Z"))).toBe("2026-12-08T10:00:00.000Z");
  });
});
