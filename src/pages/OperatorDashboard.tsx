import { Fragment, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mail, ScanLine, Send, UserCheck, Trash2, Building2, Plus, Upload, ImageIcon, Search, MessageSquare, ExternalLink } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Tables, Database } from "@/integrations/supabase/types";
import { RegisterMailDialog } from "@/components/RegisterMailDialog";
import { AssignTenantDialog } from "@/components/AssignTenantDialog";
import { ScanUploadButton } from "@/components/ScanUploadButton";
import { uploadScanFile } from "@/components/ScanUploadDialog";
import { toast } from "sonner";
import { MailItemLogSheet } from "@/components/MailItemLogSheet";
import { OperatorMailItemDialog } from "@/components/OperatorMailItemDialog";
import { cn } from "@/lib/utils";
import { getMailRowColor } from "@/lib/mailRowColor";
import { isDestroyedMail, isGoneMail, isScanOutcome } from "@/lib/mailActions";
import { baseTier, hasMondayAndThursday, getNextMondayOrThursday, lettersPortoIncluded, isFreeScanDay } from "@/lib/tiers";
import { PhotoHoverPreview } from "@/components/PhotoHoverPreview";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

function isUnprocessed(item: MailItem): boolean {
  const doneStatuses = ["sendt_med_dao", "sendt_med_postnord", "sendt_retur", "arkiveret"];
  if (doneStatuses.includes(item.status)) return false;
  if (isGoneMail(item)) return false;
  // A scanned letter with a new action (e.g. shipment) is work again.
  if (isScanOutcome(item)) return false;
  return true;
}

type MailItem = Tables<"mail_items"> & { tenants?: { company_name: string; default_mail_action: string | null; default_package_action: string | null; has_unpaid_invoice?: boolean; tenant_types?: { name: string } | null } | null };

function getTenantTypeBadgeClass(name: string): string {
  switch (name.toLowerCase()) {
    case "lite": return "bg-blue-100 text-blue-800 border-blue-200";
    case "standard": return "bg-green-100 text-green-800 border-green-200";
    case "plus": return "bg-[#00aaeb]/15 text-[#006d9e] border-[#00aaeb]/30";
    case "essential": return "bg-violet-100 text-violet-800 border-violet-200";
    case "professional": return "bg-rose-100 text-rose-800 border-rose-200";
    case "executive": return "bg-slate-800 text-slate-50 border-slate-700";
    case "fastlejer": return "bg-amber-100 text-amber-800 border-amber-200";
    case "nabo": return "bg-cyan-100 text-cyan-800 border-cyan-200";
    case "retur til afsender": return "bg-red-100 text-red-800 border-red-200";
    default: return "bg-muted text-muted-foreground border-border";
  }
}

function getNextThursday(): Date {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const daysUntil = (4 - dayOfWeek + 7) % 7;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntil);
}

function getFirstThursdayOfMonth(refDate: Date): Date {
  const first = new Date(refDate.getFullYear(), refDate.getMonth(), 1);
  const dow = first.getDay();
  const offset = (4 - dow + 7) % 7;
  return new Date(refDate.getFullYear(), refDate.getMonth(), 1 + offset);
}

function getShippingDate(tenantTypeName: string | undefined, mailType: string): Date {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (mailType !== "pakke" && hasMondayAndThursday(tenantTypeName)) {
    return getNextMondayOrThursday();
  }
  if (mailType === "pakke" || (tenantTypeName ?? "").toLowerCase() !== "lite") {
    return getNextThursday();
  }

  const firstThurs = getFirstThursdayOfMonth(now);
  if (firstThurs >= today) return firstThurs;

  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return getFirstThursdayOfMonth(nextMonth);
}

function itemNeedsScan(item: MailItem): boolean {
  if (item.chosen_action === "scan" || item.chosen_action === "standard_scan") return true;
  if (!item.chosen_action) {
    const defaultAction = item.mail_type === "pakke"
      ? item.tenants?.default_package_action
      : item.tenants?.default_mail_action;
    if (defaultAction === "scan") return true;
  }
  return false;
}

function isTodayDate(date: Date): boolean {
  const now = new Date();
  return date.getFullYear() === now.getFullYear()
    && date.getMonth() === now.getMonth()
    && date.getDate() === now.getDate();
}

function isTodayOrPastDate(date: Date): boolean {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d <= now;
}

function formatI18nDate(date: Date, t: (key: string, opts?: any) => string): string {
  const days = t("dates.days", { returnObjects: true }) as unknown as string[];
  const months = t("dates.months", { returnObjects: true }) as unknown as string[];
  const theWord = t("dates.the");
  const day = days[date.getDay()];
  const d = date.getDate();
  const month = months[date.getMonth()];
  return theWord ? `${day} ${theWord} ${d}. ${month}` : `${day} ${d}. ${month}`;
}

function formatI18nDateTime(date: Date, t: (key: string, opts?: any) => string): string {
  const months = t("dates.months", { returnObjects: true }) as unknown as string[];
  const atWord = t("dates.at");
  const d = date.getDate();
  const month = months[date.getMonth()];
  const h = date.getHours().toString().padStart(2, "0");
  const m = date.getMinutes().toString().padStart(2, "0");
  return `${d}. ${month} ${atWord} ${h}:${m}`;
}

function formatPickupDisplay(item: MailItem, t: (key: string, opts?: any) => string): string | null {
  const isoStr = (item as any).pickup_date;
  if (!isoStr) return null;
  const date = new Date(isoStr);
  if (isNaN(date.getTime())) return null;
  const days = t("dates.days", { returnObjects: true }) as unknown as string[];
  const months = t("dates.months", { returnObjects: true }) as unknown as string[];
  const theWord = t("dates.the");
  const atWord = t("dates.at");
  const dayName = days[date.getDay()];
  const d = date.getDate();
  const month = months[date.getMonth()];
  const hour = date.getHours();
  if (hour === 0) {
    return theWord ? `${dayName} ${theWord} ${d}. ${month}` : `${dayName} ${d}. ${month}`;
  }
  const prefix = theWord ? `${dayName} ${theWord} ${d}. ${month}` : `${dayName} ${d}. ${month}`;
  return `${prefix} ${atWord} ${hour.toString().padStart(2, "0")}:00-${(hour + 1).toString().padStart(2, "0")}:00`;
}

function getOperatorStatusDisplay(item: MailItem, t: (key: string, opts?: any) => string): string {
  if (item.chosen_action === "afhentet") {
    const d = new Date(item.updated_at);
    return `${t("statusDisplay.pickedUp")} ${formatI18nDateTime(d, t)}`;
  }
  if (isDestroyedMail(item)) {
    return t(item.scan_url ? "statusDisplay.letterDestroyed" : "statusDisplay.shipmentDestroyed");
  }
  if (item.status === "arkiveret") {
    return t("statusDisplay.archivedByUser");
  }
  if (item.status === "sendt_med_dao") {
    const d = new Date(item.updated_at);
    const months = t("dates.months", { returnObjects: true }) as unknown as string[];
    return `${t("statusDisplay.sentWithDao")} ${d.getDate()}. ${months[d.getMonth()]}`;
  }
  if (item.status === "sendt_med_postnord") {
    const d = new Date(item.updated_at);
    const months = t("dates.months", { returnObjects: true }) as unknown as string[];
    return `${t("statusDisplay.sentWithPostNord")} ${d.getDate()}. ${months[d.getMonth()]}`;
  }
  if (item.status === "sendt_retur") {
    const d = new Date(item.updated_at);
    const months = t("dates.months", { returnObjects: true }) as unknown as string[];
    return `${t("statusDisplay.sentReturn")} ${d.getDate()}. ${months[d.getMonth()]}`;
  }
  const action = item.chosen_action;
  if (action === "standard_scan") {
    if (item.scan_url) {
      const readLabel = item.status === "laest" ? t("statusDisplay.read") : t("statusDisplay.unread");
      return t("statusDisplay.scannedRead", { status: readLabel });
    }
    const tenantType = item.tenants?.tenant_types?.name;
    const scanDate = getShippingDate(tenantType ?? "Lite", "brev");
    return `${t("statusDisplay.freeScanOn")} ${formatI18nDate(scanDate, t)}`;
  }
  if (action === "standard_forsendelse") {
    const tenantType = item.tenants?.tenant_types?.name;
    if (item.mail_type === "pakke") {
      const shipDate = getNextThursday();
      return `${t("statusDisplay.shouldSendLatest")} ${formatI18nDate(shipDate, t)}`;
    }
    const shipDate = getShippingDate(tenantType ?? "Lite", "brev");
    return `${t("statusDisplay.shouldSend")} ${formatI18nDate(shipDate, t)}`;
  }
  if (action === "send" || action === "under_forsendelse") {
    const rawType = item.tenants?.tenant_types?.name;
    const shipDate = item.mail_type !== "pakke" && hasMondayAndThursday(rawType) ? getNextMondayOrThursday() : getNextThursday();
    return `${t("statusDisplay.shouldSend")} ${formatI18nDate(shipDate, t)}`;
  }
  if (action === "afhentning") {
    const pickupText = formatPickupDisplay(item, t);
    return pickupText ? `${t("statusDisplay.pickupOrdered")} ${pickupText}` : t("statusDisplay.pickupOrdered");
  }
  if (action === "gratis_afhentning") {
    const pickupText = formatPickupDisplay(item, t);
    if (pickupText) return `${t("statusDisplay.freePickup")} ${pickupText}`;
    const nextDate = getShippingDate("Lite", "brev");
    return `${t("statusDisplay.freePickup")} ${formatI18nDate(nextDate, t)}`;
  }
  if (action === "scan") {
    if (item.scan_url) {
      const readLabel = item.status === "laest" ? t("statusDisplay.read") : t("statusDisplay.unread");
      return t("statusDisplay.scannedRead", { status: readLabel });
    }
    const updated = new Date(item.updated_at);
    return `${t("statusDisplay.scanOrdered")} ${formatI18nDateTime(updated, t)}`;
  }
  if (action === "destruer") {
    const updated = new Date(item.updated_at);
    return `${t("statusDisplay.shouldDestroy")} ${formatI18nDateTime(updated, t)}`;
  }
  if (action === "daglig") {
    const updated = new Date(item.updated_at);
    return `${t("statusDisplay.officeDeliveryAt")} ${formatI18nDateTime(updated, t)}`;
  }
  if (!action) {
    const defaultAction = item.mail_type === "pakke"
      ? item.tenants?.default_package_action
      : item.tenants?.default_mail_action;
    if (defaultAction === "send" || defaultAction === "under_forsendelse") {
      const shipDate = getShippingDate(item.tenants?.tenant_types?.name, item.mail_type);
      return `${t("statusDisplay.shouldSend")} ${formatI18nDate(shipDate, t)}`;
    }
    if (defaultAction === "scan") {
      if (item.scan_url) {
        const readLabel = item.status === "laest" ? t("statusDisplay.read") : t("statusDisplay.unread");
        return t("statusDisplay.scannedRead", { status: readLabel });
      }
      const tenantType = baseTier(item.tenants?.tenant_types?.name);
      if (tenantType === "Standard") {
        const scanDate = getShippingDate(item.tenants?.tenant_types?.name, "brev");
        return `${t("statusDisplay.standardScan")} ${formatI18nDate(scanDate, t)}`;
      }
      const received = new Date(item.received_at);
      return `${t("statusDisplay.scanOrdered")} - ${formatI18nDateTime(received, t)}`;
    }
    if (defaultAction === "afhentning") {
      const shipDate = getShippingDate(item.tenants?.tenant_types?.name, item.mail_type);
      return `${t("statusDisplay.standardPickup")} ${formatI18nDate(shipDate, t)}`;
    }
    if (defaultAction === "destruer") return t("statusDisplay.destroyStandard");
    if (defaultAction === "daglig") return t("statusDisplay.officeStandard");
    if (defaultAction) {
      return `${t(`actions.${defaultAction}`, { defaultValue: defaultAction })} (standard)`;
    }
  }
  return t(`status.${item.status}`, { defaultValue: item.status });
}

const MAIL_PRICING_DEFAULTS: Record<string, Record<string, string>> = {
  Lite: { ekstraForsendelse: "50 kr.", ekstraScanning: "50 kr. pr. brev", ekstraAfhentning: "50 kr. pr. afhentning" },
  Standard: { ekstraForsendelse: "Inkluderet", ekstraScanning: "30 kr. pr. brev", ekstraAfhentning: "30 kr. pr. afhentning" },
  Plus: { ekstraForsendelse: "Inkluderet", ekstraScanning: "Inkluderet", ekstraAfhentning: "Inkluderet" },
};

const PACKAGE_PRICING_DEFAULTS: Record<string, Record<string, string>> = {
  Lite: { haandteringsgebyr: "50 kr." },
  Standard: { haandteringsgebyr: "30 kr." },
  Plus: { haandteringsgebyr: "10 kr." },
};

const ACTION_TO_FEE_KEY: Record<string, string> = {
  scan: "ekstraScanning",
  send: "ekstraForsendelse",
  under_forsendelse: "ekstraForsendelse",
  afhentning: "ekstraAfhentning",
};

function getItemFee(item: MailItem, pricing: Record<string, Record<string, Record<string, string>>>): string {
  if (!item.chosen_action) {
    if (!item.tenant_id) return "—";
    const tier = baseTier(item.tenants?.tenant_types?.name);
    const defAction = item.mail_type === "pakke"
      ? item.tenants?.default_package_action
      : item.tenants?.default_mail_action;
    if (!defAction) return "—";

    if (item.mail_type === "pakke") {
      if (defAction === "afhentning") {
        if (tier === "Plus") return "10 kr.";
        if (tier === "Standard") return "30 kr.";
        return "50 kr.";
      }
      if (defAction === "send") {
        if (tier === "Plus") return "10 kr. + porto";
        if (tier === "Standard") return "30 kr. + porto";
        return "50 kr. + porto";
      }
      if (defAction === "destruer") return "0 kr.";
      return "—";
    }
    if (defAction === "send" || defAction === "forsendelse") {
      if ((tier === "Lite" || tier === "Standard") && !lettersPortoIncluded(item.tenants?.tenant_types?.name)) return "0 kr. + porto";
      return "0 kr.";
    }
    return "0 kr.";
  }
  if (item.chosen_action === "standard_forsendelse") {
    if (item.mail_type === "pakke") {
      const tier = baseTier(item.tenants?.tenant_types?.name);
      if (tier === "Plus") return "10 kr. + porto";
      if (tier === "Standard") return "30 kr. + porto";
      return "50 kr. + porto";
    }
    return "0 kr. + porto";
  }
  if (item.chosen_action === "standard_scan") return "0 kr.";
  if (item.chosen_action === "gratis_afhentning") return "0 kr.";
  const tier = baseTier(item.tenants?.tenant_types?.name);
  if (!tier) return "—";

  if (item.mail_type === "pakke") {
    if (item.chosen_action === "destruer" || item.chosen_action === "destrueret") return "0 kr.";
    const tier2 = baseTier(item.tenants?.tenant_types?.name);
    if (item.chosen_action === "afhentning") {
      if (tier2 === "Plus") return "10 kr.";
      if (tier2 === "Standard") return "30 kr.";
      return "50 kr.";
    }
    if (tier2 === "Plus") return "10 kr. + porto";
    if (tier2 === "Standard") return "30 kr. + porto";
    return "50 kr. + porto";
  }

  const defaultAction = item.tenants?.default_mail_action;
  if (item.chosen_action === defaultAction) {
    if (item.chosen_action === "afhentning" && tier !== "Plus") {
      const pd = (item as any).pickup_date ? new Date((item as any).pickup_date) : null;
      if (pd && !isNaN(pd.getTime())) {
        const isLite = tier === "Lite";
        const isFreeDay = isLite
          ? (() => {
              const firstThurs = getFirstThursdayOfMonth(pd);
              return pd.getDate() === firstThurs.getDate()
                && pd.getMonth() === firstThurs.getMonth();
            })()
          : (pd.getDay() === 4 || (pd.getDay() === 1 && hasMondayAndThursday(item.tenants?.tenant_types?.name)));
        if (!isFreeDay) {
          return tier === "Standard" ? "30 kr." : "50 kr.";
        }
      }
    }
    if (item.chosen_action === "send" || item.chosen_action === "forsendelse") {
      // Standard-forsendelsesdag (gratis) for Lite og Standard – kun porto
      if ((tier === "Lite" || tier === "Standard") && !lettersPortoIncluded(item.tenants?.tenant_types?.name)) return "0 kr. + porto";
      return "0 kr.";
    }
    if (item.chosen_action === "scan") {
      if (tier === "Plus" || isFreeScanDay(item.tenants?.tenant_types?.name)) return "0 kr.";
      if (tier === "Standard") return "30 kr.";
      return "50 kr.";
    }
    return "0 kr.";
  }

  if (item.chosen_action === "afhentning" && tier !== "Plus") {
    const pd = (item as any).pickup_date ? new Date((item as any).pickup_date) : null;
    if (pd && !isNaN(pd.getTime())) {
      const isLite = tier === "Lite";
      const isFreeDay = isLite
        ? (() => {
            const firstThurs = getFirstThursdayOfMonth(pd);
            return pd.getDate() === firstThurs.getDate()
              && pd.getMonth() === firstThurs.getMonth();
          })()
        : (pd.getDay() === 4 || (pd.getDay() === 1 && hasMondayAndThursday(item.tenants?.tenant_types?.name)));
      if (isFreeDay) return "0 kr.";
    }
  }

  if (item.chosen_action === "send" || item.chosen_action === "forsendelse") {
    if (tier === "Lite") return "50 kr. + porto";
    if (tier === "Standard") return "0 kr. + porto";
    return "0 kr.";
  }

  if (item.chosen_action === "scan" && isFreeScanDay(item.tenants?.tenant_types?.name)) return "0 kr.";

  const feeKey = ACTION_TO_FEE_KEY[item.chosen_action];
  if (!feeKey) return "—";

  const mailPricing = pricing.brev?.[tier] ?? MAIL_PRICING_DEFAULTS[tier];
  const fee = mailPricing?.[feeKey];
  if (!fee) return "—";
  return fee.split("—")[0].trim();
}

const OperatorDashboard = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [mailItems, setMailItems] = useState<MailItem[]>([]);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mailTypeFilter, setMailTypeFilter] = useState<"all" | "brev" | "pakke">("all");
  const [assignTenantItem, setAssignTenantItem] = useState<MailItem | null>(null);
  const [pricing, setPricing] = useState<Record<string, Record<string, Record<string, string>>>>({});
  const [logMailItemId, setLogMailItemId] = useState<string | null>(null);
  const [dragOverItemId, setDragOverItemId] = useState<string | null>(null);
  const [editItem, setEditItem] = useState<MailItem | null>(null);
  const [unprocessedOnly, setUnprocessedOnly] = useState(false);

  const CARD_FILTERS = [
    {
      title: t("operatorDashboard.notAssigned"),
      icon: UserCheck,
      color: "text-destructive",
      filter: (item: MailItem) => !item.tenant_id,
    },
    {
      title: t("operatorDashboard.openAndScan"),
      icon: ScanLine,
      color: "text-primary",
      filter: (item: MailItem) => itemNeedsScan(item),
      countFilter: (item: MailItem) => {
        if (item.scan_url) return false;
        if (!itemNeedsScan(item)) return false;
        if (item.chosen_action === "scan") return true;
        const scanDate = getShippingDate(item.tenants?.tenant_types?.name, item.mail_type);
        return isTodayOrPastDate(scanDate);
      },
    },
    {
      title: t("operatorDashboard.sendCard"),
      icon: Send,
      color: "text-primary",
      filter: (item: MailItem) => item.chosen_action === "send" || item.chosen_action === "under_forsendelse" || item.status === "sendt_med_dao" || item.status === "sendt_med_postnord",
      countFilter: (item: MailItem) => {
        if (item.chosen_action !== "send") return false;
        const shipDate = getShippingDate(item.tenants?.tenant_types?.name, item.mail_type);
        return isTodayDate(shipDate);
      },
    },
    {
      title: t("operatorDashboard.pickup"),
      icon: Mail,
      color: "text-primary",
      filter: (item: MailItem) => item.chosen_action === "afhentning" || item.chosen_action === "gratis_afhentning",
      countFilter: (item: MailItem) => {
        if (item.chosen_action === "gratis_afhentning") {
          if (item.pickup_date) return isTodayDate(new Date(item.pickup_date));
          return isTodayDate(getShippingDate("Lite", "brev"));
        }
        if (item.chosen_action !== "afhentning" || !item.pickup_date) return false;
        return isTodayDate(new Date(item.pickup_date));
      },
    },
    {
      title: t("operatorDashboard.destroy"),
      icon: Trash2,
      color: "text-destructive",
      filter: (item: MailItem) => item.chosen_action === "destruer" || item.chosen_action === "destrueret",
      countFilter: (item: MailItem) => item.chosen_action === "destruer" && item.status !== "arkiveret",
    },
    {
      title: t("operatorDashboard.officeDelivery"),
      icon: Building2,
      color: "text-primary",
      filter: (item: MailItem) => item.chosen_action === "daglig",
    },
  ];

  const refreshMail = async () => {
    const { data } = await supabase
      .from("mail_items")
      .select("*, tenants(company_name, default_mail_action, default_package_action, has_unpaid_invoice, tenant_types(name))")
      .or("status.in.(ny,afventer_handling,ulaest,laest,sendt_med_dao,sendt_med_postnord,arkiveret,sendt_retur)")
      .order("stamp_number", { ascending: false, nullsFirst: false });
    const hiddenTypes = ["Retur til afsender", "Nabo"];
    const filtered = (data ?? []).filter(
      (item: any) => !hiddenTypes.includes(item.tenants?.tenant_types?.name)
    );
    setMailItems(filtered);
  };

  useEffect(() => {
    const fetchPricing = async () => {
      const { data } = await supabase.from("pricing_settings").select("*");
      if (data) {
        const map: Record<string, Record<string, Record<string, string>>> = {};
        for (const row of data) {
          if (!map[row.category]) map[row.category] = {};
          if (!map[row.category][row.tier]) map[row.category][row.tier] = {};
          map[row.category][row.tier][row.field_key] = row.field_value;
        }
        setPricing(map);
      }
    };
    fetchPricing();
  }, []);

  useEffect(() => {
    refreshMail();

    let channel: ReturnType<typeof supabase.channel> | null = null;
    let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const createChannel = () => {
      if (cancelled) return;
      channel = supabase
        .channel('operator-mail-updates-' + Date.now())
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'mail_items' },
          () => { refreshMail(); }
        )
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            console.warn('Realtime channel error, reconnecting...', status);
            if (channel) supabase.removeChannel(channel);
            reconnectTimeout = setTimeout(() => {
              createChannel();
              refreshMail();
            }, 3000);
          }
        });
    };

    createChannel();

    return () => {
      cancelled = true;
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  const counts = CARD_FILTERS.map((cf) => {
    const fn = cf.countFilter ?? cf.filter;
    return {
      ...cf,
      count: mailItems.filter((item) => isUnprocessed(item) && fn(item)).length,
    };
  });

  const activeFilter = CARD_FILTERS.find((cf) => cf.title === selectedCard);
  const scanView = selectedCard === t("operatorDashboard.openAndScan");
  const scanFilter = CARD_FILTERS.find((cf) => cf.title === t("operatorDashboard.openAndScan"))!;
  // Use the card's existing due-date rule for both the count and the visible queue.
  const scanGroup = (item: MailItem): "today" | "later" | "done" => {
    if (!isUnprocessed(item)) return "done";
    return scanFilter.countFilter!(item) ? "today" : "later";
  };
  const scanGroupLabel = (group: "today" | "later" | "done") => t(`operatorDashboard.${{
    today: "scanToday", later: "scanLater", done: "scanCompleted",
  }[group]}`);
  const cardFiltered = activeFilter ? mailItems.filter(activeFilter.filter) : mailItems;
  const filteredItems = searchQuery
    ? cardFiltered.filter((item) => {
        const q = searchQuery.toLowerCase();
        return (
          item.tenants?.company_name?.toLowerCase().includes(q) ||
          item.stamp_number?.toString().includes(q)
        );
      })
    : cardFiltered;
  const getProcessingDate = (item: MailItem): Date => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tier = baseTier(item.tenants?.tenant_types?.name);
    const action = item.chosen_action
      ?? (item.mail_type === "pakke"
        ? item.tenants?.default_package_action
        : item.tenants?.default_mail_action)
      ?? null;

    switch (action) {
      case "scan":
      case "destruer":
      case "daglig":
        return today;
      case "standard_scan":
        return getShippingDate(tier, "brev");
      case "send":
      case "under_forsendelse":
        return getNextThursday();
      case "standard_forsendelse":
        return getShippingDate(tier, item.mail_type);
      case "afhentning":
        return item.pickup_date ? new Date(item.pickup_date) : getShippingDate(tier, item.mail_type);
      case "gratis_afhentning":
        return getShippingDate("Lite", "brev");
      default:
        return item.received_at ? new Date(item.received_at) : today;
    }
  };

  const isDoneItem = (item: MailItem): boolean => {
    if (["sendt_med_dao", "sendt_med_postnord", "sendt_retur", "arkiveret"].includes(item.status as string)) return true;
    if (selectedCard === t("operatorDashboard.openAndScan") && item.scan_url) return true;
    return false;
  };

  const sortedItems = [...filteredItems].sort((a, b) => {
    if (!selectedCard) {
      if (a.stamp_number == null) return 1;
      if (b.stamp_number == null) return -1;
      return (b.stamp_number ?? 0) - (a.stamp_number ?? 0);
    }
    const aDone = isDoneItem(a);
    const bDone = isDoneItem(b);
    if (scanView) {
      const priority = { today: 0, later: 1, done: 2 };
      const groupDiff = priority[scanGroup(a)] - priority[scanGroup(b)];
      if (groupDiff !== 0) return groupDiff;
    }
    if (aDone !== bDone) return aDone ? 1 : -1;
    const diff = getProcessingDate(a).getTime() - getProcessingDate(b).getTime();
    if (diff !== 0) return diff;
    return (b.stamp_number ?? 0) - (a.stamp_number ?? 0);
  });
  const filteredByType = mailTypeFilter === "all" ? sortedItems : sortedItems.filter(i => i.mail_type === mailTypeFilter);
  const displayItems = unprocessedOnly ? filteredByType.filter(isUnprocessed) : filteredByType;

  const handleCardClick = (title: string) => {
    setSelectedCard((prev) => (prev === title ? null : title));
  };

  const dateLocaleStr = i18n.language === "da" ? "da-DK" : "en-GB";

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <h2 className="text-xl md:text-2xl font-bold">{t("operatorDashboard.title")}</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/bulk-upload")} className="gap-2">
            <Upload className="h-4 w-4" /> {t("operatorDashboard.bulkUpload")}
          </Button>
          <Button onClick={() => setDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" /> {t("operatorDashboard.registerMail")}
          </Button>
        </div>
      </div>
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-6">
        {counts.map((card) => (
          <Card
            key={card.title}
            className={`cursor-pointer transition-shadow hover:shadow-md ${selectedCard === card.title ? "ring-2 ring-primary" : ""}`}
            onClick={() => handleCardClick(card.title)}
          >
            <CardHeader className="flex flex-row items-center justify-between p-3 pb-1">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <card.icon className={`h-4 w-4 ${card.color}`} />
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <div className="text-2xl font-bold">{card.count}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between mb-3 gap-4">
          <h3 className="text-lg font-semibold">{selectedCard ?? t("operatorDashboard.allShipments")}</h3>
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("operatorDashboard.searchTenantOrNumber")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
        </div>
        <div className="flex items-center gap-4 mb-3">
          <RadioGroup
            value={mailTypeFilter}
            onValueChange={(v) => setMailTypeFilter(v as "all" | "brev" | "pakke")}
            className="flex items-center gap-4"
          >
            <div className="flex items-center gap-1.5">
              <RadioGroupItem value="all" id="op-filter-all" />
              <Label htmlFor="op-filter-all" className="cursor-pointer">{t("common.all")}</Label>
            </div>
            <div className="flex items-center gap-1.5">
              <RadioGroupItem value="brev" id="op-filter-brev" />
              <Label htmlFor="op-filter-brev" className="cursor-pointer">{t("common.letters")}</Label>
            </div>
            <div className="flex items-center gap-1.5">
              <RadioGroupItem value="pakke" id="op-filter-pakke" />
              <Label htmlFor="op-filter-pakke" className="cursor-pointer">{t("common.packages")}</Label>
            </div>
          </RadioGroup>
          <div className="flex items-center gap-1.5 ml-2">
            <Checkbox
              id="op-filter-unprocessed"
              checked={unprocessedOnly}
              onCheckedChange={(v) => setUnprocessedOnly(!!v)}
            />
            <Label htmlFor="op-filter-unprocessed" className="cursor-pointer">{t("common.unprocessed")}</Label>
          </div>
        </div>
        {scanView && (
          <div className="mb-4 rounded-lg border border-primary/20 bg-primary/5 p-3">
            <p className="font-semibold">{t("operatorDashboard.scanTodayCount", { count: displayItems.filter(item => scanGroup(item) === "today").length })}</p>
            <p className="text-sm text-muted-foreground">{t("operatorDashboard.scanQueueHint")}</p>
          </div>
        )}
        {displayItems.length === 0 ? (
          <p className="text-muted-foreground">{t("operatorDashboard.noItems")}</p>
        ) : (
          <Table className="min-w-[700px]">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[60px]">{t("common.photo")}</TableHead>
                <TableHead>{t("common.type")}</TableHead>
                <TableHead>{t("operatorDashboard.tenant")}</TableHead>
                <TableHead>{t("operatorDashboard.stampNumber")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead>{t("common.fee")}</TableHead>
                <TableHead>{t("common.received")}</TableHead>
                <TableHead>{t("common.scan")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayItems.map((item, index) => {
                const group = scanView ? scanGroup(item) : null;
                const startsGroup = group && (index === 0 || scanGroup(displayItems[index - 1]) !== group);
                const canDropScan = itemNeedsScan(item) && !(item as any).scan_url && !!item.tenant_id;
                const handleRowDrop = async (e: React.DragEvent) => {
                  e.preventDefault();
                  setDragOverItemId(null);
                  if (!canDropScan) return;
                  const file = e.dataTransfer.files?.[0];
                  if (!file) return;
                  const ext = file.name.split(".").pop()?.toLowerCase();
                  if (!ext || !["pdf", "png", "jpg", "jpeg"].includes(ext)) {
                    toast.error(t("scanUpload.onlyAllowed"));
                    return;
                  }
                  try {
                     await uploadScanFile(file, item.id, item.tenant_id!);
                     toast.success(t("scanUpload.uploaded"));
                     refreshMail();
                     supabase.functions.invoke("send-new-mail-email", {
                       body: { tenant_id: item.tenant_id, mail_type: "scan", stamp_number: item.stamp_number, template_slug: "new_scan" },
                     }).catch((err: any) => console.error("send scan email failed:", err));
                  } catch (err: any) {
                    console.error("Inline scan drop error:", err, JSON.stringify(err));
                    const detail = err?.message || err?.error?.message || err?.statusText || (typeof err === "string" ? err : "");
                    toast.error(detail ? `${t("scanUpload.couldNotUpload")}: ${detail}` : t("scanUpload.couldNotUpload"));
                  }
                };
                return (
                <Fragment key={item.id}>
                {startsGroup && (
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableCell colSpan={8} className="py-3 font-semibold">
                      {scanGroupLabel(group)} ({displayItems.filter(row => scanGroup(row) === group).length})
                    </TableCell>
                  </TableRow>
                )}
                <TableRow
                  key={item.id}
                  className={cn("cursor-pointer", getMailRowColor({ ...item, effectiveAction: item.chosen_action ?? (item.mail_type === "pakke" ? item.tenants?.default_package_action : item.tenants?.default_mail_action) ?? null }), dragOverItemId === item.id && canDropScan && "ring-2 ring-primary ring-inset bg-primary/5")}
                  onClick={() => setEditItem(item)}
                  onDragOver={(e) => { if (canDropScan) { e.preventDefault(); setDragOverItemId(item.id); } }}
                  onDragLeave={() => setDragOverItemId(null)}
                  onDrop={handleRowDrop}
                >
                  <TableCell>
                    <PhotoHoverPreview photoUrl={item.photo_url} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={item.mail_type === "pakke" ? "secondary" : "outline"}>
                        {item.mail_type === "pakke" ? t("common.package") : t("common.letter")}
                      </Badge>
                      {(item as any).is_registered && item.mail_type !== "pakke" && (
                        <span className="inline-flex items-center justify-center w-5 h-5 border border-current font-bold text-xs rounded-sm">R</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell
                    className="cursor-pointer"
                    onClick={(e) => { e.stopPropagation(); setAssignTenantItem(item); }}
                  >
                    {item.tenants?.company_name ? (
                      <span className="text-primary hover:underline">
                        {item.tenants.company_name}
                        {item.tenants?.tenant_types?.name && (
                          <Badge className={cn("ml-1.5 text-[10px] px-1.5 py-0 font-medium", getTenantTypeBadgeClass(item.tenants.tenant_types.name))}>
                            {item.tenants.tenant_types.name}
                          </Badge>
                        )}
                        {item.tenants?.has_unpaid_invoice && (
                          <Badge variant="destructive" className="ml-1.5 text-[10px] px-1.5 py-0">{t("operatorDashboard.unpaid")}</Badge>
                        )}
                      </span>
                    ) : (
                      <span className="text-destructive font-medium hover:underline">{t("common.notAssigned")}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5">
                      {item.stamp_number ?? "—"}
                      {item.notes && !(item as any).note_read && (
                        <MessageSquare className="h-3.5 w-3.5 text-primary fill-primary" />
                      )}
                    </span>
                  </TableCell>
                  <TableCell>
                    {group === "today" && (
                      <Badge className="mb-1 mr-2">{t("operatorDashboard.scanToday")}</Badge>
                    )}
                    <Badge variant="outline">{getOperatorStatusDisplay(item, t)}</Badge>
                    {item.status === "sendt_med_postnord" && item.tracking_number && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-2 h-7 text-xs border-blue-500 text-blue-600 hover:bg-blue-50 gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(`https://tracking.postnord.com/da/tracking?id=${item.tracking_number}`, "_blank");
                        }}
                      >
                        <ExternalLink className="h-3 w-3" />
                        {t("operatorDashboard.trackPackage")}
                      </Button>
                    )}
                  </TableCell>
                  <TableCell>{getItemFee(item, pricing)}</TableCell>
                  <TableCell>
                    <button
                      type="button"
                      className="text-primary hover:underline cursor-pointer bg-transparent border-none p-0 text-sm"
                      onClick={(e) => { e.stopPropagation(); setLogMailItemId(item.id); }}
                    >
                      {new Date(item.received_at).toLocaleDateString(dateLocaleStr)}
                    </button>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    {itemNeedsScan(item) && !(item as any).scan_url && item.tenant_id && (
                      <ScanUploadButton
                        mailItemId={item.id}
                        tenantId={item.tenant_id}
                        onUploaded={refreshMail}
                      />
                    )}
                    {(item as any).scan_url && (
                      <Badge className="bg-primary/10 text-primary border-primary/20">
                        <ScanLine className="h-3 w-3 mr-1" /> {t("operatorDashboard.scanned")}
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
                </Fragment>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      <RegisterMailDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      {assignTenantItem && (
        <AssignTenantDialog
          mailItem={assignTenantItem}
          open={!!assignTenantItem}
          onOpenChange={(v) => { if (!v) setAssignTenantItem(null); }}
          onAssigned={() => { refreshMail(); setAssignTenantItem(null); }}
        />
      )}
      <MailItemLogSheet mailItemId={logMailItemId} open={!!logMailItemId} onOpenChange={(v) => { if (!v) setLogMailItemId(null); }} />
      {editItem && (
        <OperatorMailItemDialog
          item={editItem}
          open={!!editItem}
          onOpenChange={(v) => { if (!v) setEditItem(null); }}
          onSaved={() => { refreshMail(); setEditItem(null); }}
          onReassignTenant={() => { setAssignTenantItem(editItem); setEditItem(null); }}
        />
      )}
    </div>
  );
};

export default OperatorDashboard;
