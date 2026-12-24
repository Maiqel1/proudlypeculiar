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
    name: "DIY",
    line: "Make it yourself with our template.",
    body: "Get our template, fill it with letters and photos from their people, then print it or send it round yourself.",
    price: null,
  },
  {
    id: "soft",
    name: "DFY Digital",
    line: "Done for you, sent as a print-ready file.",
    body: "Send us the letters and photos and we design every page. You get the file to print wherever you are. Made for anyone outside Nigeria, or far from Abuja.",
    price: null,
  },
  {
    id: "print",
    name: "DFY Print",
    line: "Done for you, printed and delivered.",
    body: "We design it, print it, wrap it up and send it to your door, ready to hand over.",
    price: null,
  },
];

export const ORDER_LINK = "https://wa.link/6hndc1";

export const DIY_LINK = ORDER_LINK;

export function unlockLink(issue: { honoree: string; slug: string }) {
  return whatsappLink(`Hi! I'd like to unlock my Cover Story for ${issue.honoree}. The issue code is ${issue.slug}.`);
}

export function publishLine() {
  return "When it's ready, message us on WhatsApp to unlock the flipbook and PDF.";
}
