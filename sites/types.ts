/** Opening time in 24h local time. A close at or before open means it closes the next day. */
export type DayHours = { open: string; close: string } | null;
/** Sunday first. */
export type WeekHours = [DayHours, DayHours, DayHours, DayHours, DayHours, DayHours, DayHours];

export const SITE_TYPES = ["general", "cafe", "dental", "fashion", "ecommerce"] as const;
export type SiteType = (typeof SITE_TYPES)[number];

export const SITE_ICONS = ["chat", "coffee", "tooth", "shirt", "bag"] as const;
export type SiteIcon = (typeof SITE_ICONS)[number];

export type QA = {
  id: string;
  question: string;
  /** Other ways visitors ask the same thing. */
  aliases?: string[];
  /** Limit to certain pages: "/menu" for one page, "/shop/*" for a section. */
  pages?: string[];
  /** Show as a quick button in the chat. */
  chip?: boolean;
} & (
  | { answer: string }
  /** open-status: works out whether you are open. contact: shows the contact card. */
  | { action: "open-status" | "contact" }
);

export type Contact = {
  icon: "phone" | "mail" | "message";
  label: string;
  detail: string;
  href: string;
};

export type Site = {
  id: string;
  /** Goes up by one on every save, so two people cannot overwrite each other. */
  revision: number;
  enabled: boolean;
  type: SiteType;
  name: string;
  /** Websites allowed to show this widget. Subdomains are included. */
  domains: string[];
  timezone: string;
  /** Null for businesses without opening hours, such as online shops. */
  hours: WeekHours | null;

  icon: SiteIcon;
  /** Shown instead of the icon. */
  logoUrl: string;
  theme: { primary: string; secondary: string };
  position: "right" | "left";
  launcher: string;
  status: string;
  greeting: string[];

  qa: QA[];
  /** How the AI should behave. {{business_name}} and {{website}} are filled in. */
  instructions: string;
  /** Facts the AI may use for questions the Q&A does not cover. */
  knowledge: string;

  contacts: Contact[];
  /** Where "Leave a message" is sent. Never sent to visitors. */
  webhook: string;
};

/** The part of a site that is sent to the browser. */
export type PublicSite = Pick<
  Site,
  "id" | "name" | "icon" | "logoUrl" | "theme" | "position" | "launcher" | "status" | "greeting" | "contacts"
> & {
  enabled: true;
  initials: string;
  chips: { id: string; label: string }[];
  contactId: string | null;
  leaveMessage: boolean;
};

export type Reply = { text: string; contact?: boolean };
