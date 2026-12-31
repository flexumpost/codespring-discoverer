import { describe, expect, it } from "vitest";
import { buildActionCards, canCancelMailAction, isDestroyedMail, isDestructionRequested, isMailCompleted } from "./mailActions";

const t = ((key: string) => key) as never;
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
const mail = (chosen_action: string | null, status: string, scannedDaysAgo?: number) => ({
  chosen_action,
  status,
  mail_type: "brev",
  scan_url: scannedDaysAgo === undefined ? null : "scan.pdf",
  scanned_at: scannedDaysAgo === undefined ? null : daysAgo(scannedDaysAgo),
});
const actions = (item: ReturnType<typeof mail>) =>
  buildActionCards({ item, tier: "Standard", rawTier: "Professional", t }).map((card) => card.action);

describe("archived mail", () => {
  it("can always be reactivated", () => {
    for (const action of ["under_forsendelse", "afhentet", "destruer", "destrueret"]) {
      expect(actions(mail(action, "arkiveret"))).toEqual(["__reactivate__"]);
    }
  });
});

describe("mail we no longer have", () => {
  it("can only be archived when picked up, destroyed or sent", () => {
    expect(actions(mail("afhentet", "laest"))).toEqual(["__archive__"]);
    expect(actions(mail("destrueret", "laest"))).toEqual(["__archive__"]);
    expect(actions(mail("under_forsendelse", "sendt_med_dao"))).toEqual(["__archive__"]);
  });

  it("does not treat a requested destruction as done", () => {
    expect(isDestroyedMail(mail("destruer", "afventer_handling"))).toBe(false);
    expect(isMailCompleted(mail("destruer", "afventer_handling"))).toBe(false);
  });
});

describe("scanned mail", () => {
  it("offers another action within 30 days", () => {
    expect(actions(mail("scan", "laest", 29))).toEqual(
      expect.arrayContaining(["send", "afhentning", "destruer", "__archive__"]),
    );
  });

  it("is destroyed after 30 days and can only be archived", () => {
    expect(isDestroyedMail(mail("scan", "laest", 30))).toBe(true);
    expect(actions(mail("scan", "laest", 30))).toEqual(["__archive__"]);
  });

  it("is not destroyed when another action was chosen in time", () => {
    expect(isDestroyedMail(mail("send", "afventer_handling", 31))).toBe(false);
    expect(isMailCompleted(mail("send", "afventer_handling", 31))).toBe(false);
  });
});


describe("cancelling a choice", () => {
  it("allows cancelling an ordinary choice before the mail is handled", () => {
    expect(canCancelMailAction(mail("send", "afventer_handling"))).toBe(true);
    expect(actions(mail("send", "afventer_handling"))).toContain("__cancel__");
  });

  it("never allows a requested destruction to be cancelled or replaced", () => {
    expect(isDestructionRequested(mail("destruer", "afventer_handling"))).toBe(true);
    expect(canCancelMailAction(mail("destruer", "afventer_handling"))).toBe(false);
    expect(actions(mail("destruer", "afventer_handling"))).toEqual([]);
  });

  it("does not allow cancellation after scanning, sending, pickup or archiving", () => {
    expect(canCancelMailAction(mail("scan", "laest", 1))).toBe(false);
    expect(canCancelMailAction(mail("send", "sendt_med_dao"))).toBe(false);
    expect(canCancelMailAction(mail("afhentet", "laest"))).toBe(false);
    expect(canCancelMailAction(mail("send", "arkiveret"))).toBe(false);
    expect(actions(mail("scan", "laest", 1))).not.toContain("__cancel__");
  });
});
