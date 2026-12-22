import { whatsappLink } from "./site";

export type OrderOptionId = "diy" | "soft" | "print";

export type OrderOption = {
  id: OrderOptionId;
  name: string;
  line: string;
  body: string;
  price: string | null;
};

export const ORDER_OPTIONS: OrderOption[] = [
  {
    id: "diy",
    name: "Make it yourself",
    line: "Our template, your people, your layout.",
    body: "Start an issue here, send the link round and lay out the letters yourself. When it's ready, message us on WhatsApp to unlock the finished flipbook and PDF.",
    price: null,
  },
  {
    id: "soft",
    name: "We make it, you print it",
    line: "Designed by us, sent as a print-ready file.",
    body: "Send us the letters and photos and we design every page. You get the file to print wherever you are. Made for anyone outside Nigeria, or far from Abuja.",
    price: null,
  },
  {
    id: "print",
    name: "We make it and send it",
    line: "Designed, printed, packed and delivered.",
    body: "We design it, print it, wrap it up and send it to your door, ready to hand over.",
    price: null,
  },
];

export function orderLink(id: OrderOptionId) {
  const option = ORDER_OPTIONS.find((o) => o.id === id) ?? ORDER_OPTIONS[0];
  return whatsappLink(`Hi! I'd like a Cover Story: "${option.name}". Can you tell me how it works?`);
}

export function unlockLink(issue: { honoree: string; slug: string }) {
  return whatsappLink(`Hi! I'd like to unlock my Cover Story for ${issue.honoree}. The issue code is ${issue.slug}.`);
}

export function publishLine() {
  return "When it's ready, message us on WhatsApp to unlock the flipbook and PDF.";
}
