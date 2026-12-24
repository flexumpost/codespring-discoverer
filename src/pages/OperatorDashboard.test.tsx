import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import da from "@/i18n/locales/da.json";

const state = vi.hoisted(() => ({ items: [] as any[] }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => ({ select: () => table === "mail_items"
      ? { or: () => ({ order: async () => ({ data: state.items }) }) }
      : Promise.resolve({ data: [] }) }),
    channel: () => { const channel = { on: () => channel, subscribe: () => channel }; return channel; },
    removeChannel: vi.fn(),
  },
}));
vi.mock("@/components/RegisterMailDialog", () => ({ RegisterMailDialog: () => null }));
vi.mock("@/components/AssignTenantDialog", () => ({ AssignTenantDialog: () => null }));
vi.mock("@/components/MailItemLogSheet", () => ({ MailItemLogSheet: () => null }));
vi.mock("@/components/OperatorMailItemDialog", () => ({ OperatorMailItemDialog: () => null }));
vi.mock("@/components/PhotoHoverPreview", () => ({ PhotoHoverPreview: () => null }));
vi.mock("@/components/ScanUploadDialog", () => ({ uploadScanFile: vi.fn() }));
vi.mock("@/components/ScanUploadButton", () => ({ ScanUploadButton: () => <button>Upload scan</button> }));

import OperatorDashboard from "./OperatorDashboard";

function item(number: number, action: string | null, tier = "Essential", scanUrl: string | null = null) {
  return {
    id: String(number), stamp_number: number, tenant_id: "tenant", mail_type: "brev",
    status: "afventer_handling", chosen_action: action, scan_url: scanUrl,
    received_at: "2026-12-17T12:00:00Z", updated_at: "2026-12-24T10:00:00Z",
    tenants: { company_name: `Lejer ${number}`, default_mail_action: "scan", default_package_action: "send", tenant_types: { name: tier } },
  };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 24, 12));
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("operator scan queue", () => {
  it("puts today's scans first, separates later and completed scans, and matches the card count", async () => {
    // The later and completed letters have higher numbers: the due group must still come first.
    state.items = [item(900, "standard_scan", "Lite"), item(800, "scan", "Essential", "scan.pdf"),
      item(103, "scan"), item(102, "standard_scan"), item(101, null)];
    const i18n = createInstance();
    await i18n.init({ lng: "da", resources: { da: { translation: da } }, interpolation: { escapeValue: false } });
    render(<MemoryRouter><I18nextProvider i18n={i18n}><OperatorDashboard /></I18nextProvider></MemoryRouter>);
    await screen.findByText("Lejer 900");
    const card = screen.getByText("Åben og scan", { exact: true }).closest("div.cursor-pointer")!;
    expect(within(card as HTMLElement).getByText("3", { exact: true })).toBeInTheDocument();
    fireEvent.click(card);
    expect(screen.getByText("Dagens scanninger: 3")).toBeInTheDocument();
    const rows = screen.getAllByRole("row");
    const contents = rows.map(row => row.textContent);
    expect(contents.findIndex(text => text?.includes("Skal scannes i dag (3)"))).toBe(1);
    expect(contents.findIndex(text => text?.includes("Planlagt til senere (1)"))).toBe(5);
    expect(contents.findIndex(text => text?.includes("Scannet / afsluttet (1)"))).toBe(7);
    for (const number of [101, 102, 103]) {
      expect(within(screen.getByText(`Lejer ${number}`).closest("tr")!).getByText("Skal scannes i dag")).toBeInTheDocument();
    }
    expect(within(screen.getByText("Lejer 900").closest("tr")!).queryByText("Skal scannes i dag")).not.toBeInTheDocument();
    expect(within(screen.getByText("Lejer 800").closest("tr")!).queryByRole("button", { name: "Upload scan" })).not.toBeInTheDocument();
  });
});