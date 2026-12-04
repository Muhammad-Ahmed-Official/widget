import type { Site } from "./types.ts";

// The sample chatbot, added to the settings page the first time it is used. Edit it there, not here.
export const brightside: Site = {
  id: "brightside",
  revision: 1,
  enabled: true,
  type: "cafe",
  name: "Brightside Coffee",
  icon: "coffee",
  logoUrl: "",
  position: "right",
  webhook: "",
  status: "Online · replies instantly",
  launcher: "Questions? Ask us",
  theme: { primary: "#B9532A", secondary: "#DA842B" },
  greeting: [
    "Hey there! I’m the Brightside helper.",
    "Ask me about opening hours, the menu, beans and subscriptions, events or private hire.",
  ],
  domains: ["example.com"],
  timezone: "Europe/London",
  hours: [
    { open: "09:00", close: "17:00" },
    { open: "07:30", close: "18:00" },
    { open: "07:30", close: "18:00" },
    { open: "07:30", close: "18:00" },
    { open: "07:30", close: "18:00" },
    { open: "07:30", close: "20:00" },
    { open: "08:00", close: "20:00" },
  ],
  contacts: [
    { icon: "phone", label: "Call the café", detail: "+44 20 0000 0000", href: "tel:+442000000000" },
    { icon: "mail", label: "Email us", detail: "hello@example.com", href: "mailto:hello@example.com" },
    { icon: "message", label: "Message us", detail: "Usually replies in 10 minutes", href: "https://wa.me/442000000000" },
  ],
  qa: [
    {
      id: "open-now",
      question: "Are you open now?",
      chip: true,
      aliases: ["Are you open", "Are you open right now", "Are you open today", "Is the café open"],
      action: "open-status",
    },
    {
      id: "menu",
      question: "What’s on the menu?",
      chip: true,
      aliases: ["menu", "Can I see the menu", "What do you serve", "Do you have a menu"],
      answer:
        "We serve espresso drinks, filter coffee, tea, pastries and toasted sandwiches. A flat white is £3.60 and pastries start at £2.80.",
    },
    {
      id: "subscription",
      question: "Coffee subscription",
      chip: true,
      aliases: ["How does the coffee subscription work", "Do you have a coffee subscription", "subscription"],
      answer:
        "Our subscription sends freshly roasted beans every two or four weeks, from £12 a bag with free delivery. You can pause or cancel at any time.",
    },
    {
      id: "events",
      question: "Book the space for an event",
      chip: true,
      aliases: ["Can I book the space", "private hire", "Do you do private hire", "Can I hire the café"],
      answer:
        "Yes, you can hire the café in the evening for up to 40 guests. Tell the team your date and guest numbers and they’ll send a quote.",
    },
    {
      id: "person",
      question: "Talk to a person",
      chip: true,
      aliases: ["Talk to a human", "Speak to someone", "Contact", "Contact details", "How do I contact you"],
      action: "contact",
    },
  ],
  instructions:
    "You are the friendly chat assistant for {{business_name}}, a neighbourhood café. Be warm and brief, like a barista who knows the regulars.",
  knowledge: `Brightside Coffee is a neighbourhood café and roastery.
Milk options: whole, semi-skimmed, oat and soy. Oat and soy cost 40p extra.
Vegan food: banana bread and a hummus and roast pepper sandwich.
Dogs are welcome. There is free Wi-Fi and step-free access.`,
};
