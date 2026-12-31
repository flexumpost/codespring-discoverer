import { describe, expect, it } from "vitest";
import { buildActionCards } from "./mailActions";

const t = ((key: string) => key) as never;
const actions = (chosen_action: string | null, status: string) =>
  buildActionCards({
    item: { chosen_action, status, scan_url: null, mail_type: "brev" },
    tier: "Standard",
    rawTier: "Professional",
    t,
  }).map((card) => card.action);

describe("picked-up mail", () => {
  it("only offers archiving, and nothing once archived", () => {
    expect(actions("afhentet", "afventer_handling")).toEqual(["__archive__"]);
    expect(actions("afhentet", "arkiveret")).toEqual([]);
  });

  it("still lets other archived mail be reactivated", () => {
    expect(actions("under_forsendelse", "arkiveret")).toEqual(["__reactivate__"]);
  });
});
