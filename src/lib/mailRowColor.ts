import type { Database } from "@/integrations/supabase/types";
import { isScanOutcome } from "@/lib/mailActions";

type MailStatus = Database["public"]["Enums"]["mail_status"];

/**
 * Returns a Tailwind background class based on the mail item's current stage.
 * Priority order: destruer → færdig → scan → send → afhentning → ikke tildelt → ny/afventer
 */
export function getMailRowColor(item: {
  status: MailStatus;
  chosen_action: string | null;
  scan_url: string | null;
  tenant_id: string | null;
  effectiveAction?: string | null;
}): string {
  const action = item.effectiveAction ?? item.chosen_action;
  // 0. Sendt med DAO → grøn (Forsendelse gennemført)
  if (item.status === "sendt_med_dao") {
    return "bg-green-200 dark:bg-green-900/40";
  }

  // 0b. Sendt med PostNord → grøn (Forsendelse gennemført)
  if (item.status === "sendt_med_postnord") {
    return "bg-green-200 dark:bg-green-900/40";
  }

  // 0c. Sendt retur → orange
  if (item.status === "sendt_retur") {
    return "bg-orange-200 dark:bg-orange-900/40";
  }

  // 1a. Afhentet → grøn (gennemført afhentning)
  if (item.chosen_action === "afhentet") {
    return "bg-green-200 dark:bg-green-900/40";
  }

  // 1b. Arkiveret (ikke destruer/afhentet) → grå
  if (item.status === "arkiveret" && item.chosen_action !== "destruer" && item.chosen_action !== "destrueret") {
    return "bg-gray-200 dark:bg-gray-900/40";
  }

  // 2. Destruer → rød
  if (action === "destruer" || action === "destrueret") {
    return "bg-red-200 dark:bg-red-900/40";
  }

  // 3a. Læst → standard grøn
  if (item.status === "laest") {
    return "bg-green-200 dark:bg-green-900/40";
  }

  // 3b. Scannet men ulæst → lysgrøn
  if (isScanOutcome(item)) {
    return "bg-green-100 dark:bg-green-800/40";
  }

  // 3b. Under forsendelse → grøn (Forsendelse gennemført)
  if (action === "under_forsendelse") {
    return "bg-green-200 dark:bg-green-900/40";
  }

  // 4. Bestilt scanning → blå
  if (
    action &&
    ["scan", "standard_scan"].includes(action) &&
    !item.scan_url
  ) {
    return "bg-blue-200 dark:bg-blue-900/40";
  }

  // 5. Bestilt forsendelse → fersken/peach
  if (
    action &&
    ["send", "standard_forsendelse", "daglig"].includes(action)
  ) {
    return "bg-orange-100 dark:bg-orange-800/40";
  }

  // 6. Bestilt afhentning → pink
  if (
    action &&
    ["afhentning", "anden_afhentningsdag", "gratis_afhentning"].includes(action)
  ) {
    return "bg-pink-200 dark:bg-pink-900/40";
  }

  // 7. Ikke tildelt → gul
  if (!item.tenant_id) {
    return "bg-yellow-200 dark:bg-yellow-900/40";
  }

  // 8. Tildelt lejer, afventer lejerens valg af handling → lyseblå
  if (item.tenant_id && !action && !item.scan_url) {
    return "bg-sky-100 dark:bg-sky-900/30";
  }

  // 9. Ny / afventer (fallback) → gul
  return "bg-yellow-100 dark:bg-yellow-900/30";
}
