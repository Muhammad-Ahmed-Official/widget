import type { DayHours, QA, Site, SiteType, WeekHours } from "../sites/types.ts";

type Template = Pick<Site, "icon" | "theme" | "launcher" | "greeting" | "hours" | "instructions" | "knowledge" | "qa"> & {
  label: string;
  description: string;
};

const day: DayHours = { open: "09:00", close: "17:00" };
const weekdays: WeekHours = [null, day, day, day, day, day, null];

const person: QA = {
  id: "person",
  question: "Talk to a person",
  aliases: ["Talk to a human", "Speak to someone", "Contact", "Contact details", "How do I contact you"],
  chip: true,
  action: "contact",
};
const openNow: QA = {
  id: "open-now",
  question: "Are you open now?",
  aliases: ["Are you open", "Are you open right now", "Are you open today"],
  chip: true,
  action: "open-status",
};
const ask = (id: string, question: string, aliases: string[], answer: string): QA => ({
  id, question, aliases, chip: true, answer,
});

// Text in << >> must be filled in by the business before its chatbot can be switched on.
export const templates: Record<SiteType, Template> = {
  general: {
    label: "General",
    description: "Any business or service",
    icon: "chat",
    theme: { primary: "#334155", secondary: "#5B6F8C" },
    launcher: "Questions? Ask us",
    greeting: ["Hi! I’m the {{business_name}} assistant.", "Ask me about our services, prices or opening hours."],
    hours: weekdays,
    instructions:
      "You are the chat assistant for {{business_name}} ({{website}}). Be friendly, clear and helpful. Help visitors understand the services and take the next step.",
    knowledge: "What we do: <<describe your business>>\nServices and prices: <<list your services>>\nWhere we are: <<your address or area>>",
    qa: [
      openNow,
      ask("services", "What services do you offer?", ["What do you do", "services"], "<<your main services>>"),
      ask("prices", "How much does it cost?", ["prices", "pricing", "What are your prices"], "<<your prices>>"),
      person,
    ],
  },
  cafe: {
    label: "Café or restaurant",
    description: "Menu, opening hours and bookings",
    icon: "coffee",
    theme: { primary: "#B9532A", secondary: "#DA842B" },
    launcher: "Questions? Ask us",
    greeting: ["Hey there! I’m the {{business_name}} helper.", "Ask me about opening hours, the menu or booking a table."],
    hours: weekdays,
    instructions:
      "You are the chat assistant for {{business_name}}. Be warm and brief, like a member of staff who knows the regulars. For allergy questions, share what is listed and suggest checking with the team.",
    knowledge: "Menu and prices: <<your menu>>\nDietary options: <<vegan, gluten free and so on>>\nAddress and parking: <<your address>>",
    qa: [
      openNow,
      ask("menu", "What’s on the menu?", ["menu", "Can I see the menu", "What do you serve"], "<<a short summary of your menu>>"),
      ask("booking", "Can I book a table?", ["book a table", "reservation", "Do you take bookings"], "<<how to book>>"),
      person,
    ],
  },
  dental: {
    label: "Dental clinic",
    description: "Treatments, prices and appointments",
    icon: "tooth",
    theme: { primary: "#0F766E", secondary: "#1C9A90" },
    launcher: "Ask our clinic",
    greeting: ["Hello! I’m the {{business_name}} assistant.", "I can help with treatments, prices and appointments. For urgent problems, please call us."],
    hours: weekdays,
    instructions:
      "You are the chat assistant for {{business_name}}, a dental clinic. Be calm, kind and reassuring, as many visitors are nervous about the dentist. Explain treatments in simple words and help visitors book an appointment.",
    knowledge:
      "Treatments and prices: <<for example check-up, cleaning, whitening, implants>>\nInsurance and payment plans: <<what you accept>>\nNew patients: <<how to register>>\nAddress and parking: <<your address>>",
    qa: [
      ask("book", "Book an appointment", ["How do I book an appointment", "appointment", "make an appointment"], "<<how to book, with your phone number or booking link>>"),
      ask("emergency", "I have a dental emergency", ["emergency", "dental emergency", "emergency appointment"], "Please call us now on <<your emergency phone number>>. If you have trouble breathing or swallowing, or bleeding that won’t stop, call your local emergency number straight away."),
      ask("prices", "How much is a check-up?", ["check-up price", "prices", "How much does a check-up cost"], "<<your check-up price>>"),
      openNow,
      person,
    ],
  },
  fashion: {
    label: "Fashion store",
    description: "Sizes, delivery and returns",
    icon: "shirt",
    theme: { primary: "#4A2545", secondary: "#94486F" },
    launcher: "Need styling help?",
    greeting: ["Hi! Welcome to {{business_name}}.", "Ask me about sizes, fabrics, delivery or returns."],
    hours: null,
    instructions:
      "You are the shopping assistant for {{business_name}}, a fashion store. Be upbeat and helpful, like a good stylist. Help with sizing, fabrics, care and outfit ideas, and only suggest products from the list below.",
    knowledge:
      "Products and prices: <<your main products>>\nSize guide: <<measurements for each size>>\nFabric and care: <<materials and washing advice>>\nPayment methods: <<what you accept>>",
    qa: [
      ask("size", "How do I find my size?", ["size guide", "What size am I", "sizing"], "<<how your sizes fit, with a link to your size guide>>"),
      ask("delivery", "How long does delivery take?", ["delivery", "delivery time", "How long is shipping", "shipping"], "<<delivery times and costs>>"),
      ask("returns", "How do I return an item?", ["returns", "return policy", "What is your return policy", "refund"], "<<your returns policy>>"),
      person,
    ],
  },
  ecommerce: {
    label: "Online shop",
    description: "Products, delivery, returns and payment",
    icon: "bag",
    theme: { primary: "#1D4ED8", secondary: "#3F7BEB" },
    launcher: "Need help?",
    greeting: ["Hi! I’m the {{business_name}} assistant.", "Ask me about products, delivery, returns or payment."],
    hours: null,
    instructions:
      "You are the shopping assistant for {{business_name}} ({{website}}). Be quick, clear and helpful. Help visitors choose a product and feel confident about buying. You cannot see orders, so send questions about an existing order to the team.",
    knowledge: "Products and prices: <<your main products>>\nWarranty: <<your warranty>>\nWhere you deliver: <<countries or areas>>",
    qa: [
      ask("order", "Where is my order?", ["track my order", "order status", "Where’s my order"], "<<how customers track an order>>"),
      ask("delivery", "How long does delivery take?", ["delivery", "delivery time", "How long is shipping", "shipping"], "<<delivery times and costs>>"),
      ask("returns", "How do I return an item?", ["returns", "return policy", "What is your return policy", "refund"], "<<your returns policy>>"),
      ask("payment", "How can I pay?", ["payment methods", "What payment methods do you accept"], "<<payment methods you accept>>"),
      person,
    ],
  },
};

export function siteFromTemplate(type: SiteType, id: string, name: string, timezone: string): Site {
  const { icon, theme, launcher, greeting, hours, instructions, knowledge, qa } = templates[type];
  return structuredClone({
    id, name, type, timezone, icon, theme, launcher, hours, instructions, knowledge, qa,
    greeting: greeting.map((line) => line.replaceAll("{{business_name}}", name)),
    revision: 0,
    enabled: false,
    domains: [],
    logoUrl: "",
    position: "right" as const,
    status: "Online · replies instantly",
    contacts: [],
    webhook: "",
  });
}
