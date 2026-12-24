import type { PaperColor } from "@/lib/palette";

export type DateCategory = "indoor" | "low-budget-outdoor" | "high-budget-outdoor";

export const DATE_CATEGORIES: Record<DateCategory, { label: string; color: PaperColor }> = {
  indoor: { label: "Stay in", color: "pink" },
  "low-budget-outdoor": { label: "Out, low budget", color: "green" },
  "high-budget-outdoor": { label: "Out, treat yourself", color: "yellow" },
};

export const DATE_CATEGORY_IDS = Object.keys(DATE_CATEGORIES) as DateCategory[];

export type DateIdea = { id: string | null; category: DateCategory; idea: string; tip: string | null; own?: boolean };

export const IDEA_MAX = 160;

export type DateLog = {
  id: string;
  ideaId: string | null;
  idea: string;
  category: DateCategory;
  acceptedAt: string;
  loggedAt: string | null;
  body: string | null;
  rating: number | null;
  photos: string[];
  local: boolean;
};

export const DATE_BODY_MAX = 2000;
export const DATE_PHOTO_MAX = 2;

export const STARTER_IDEAS: DateIdea[] = [
  { id: null, category: "indoor", idea: "Cook yourself a proper three-course dinner.", tip: "Set the table. Candles too." },
  { id: null, category: "indoor", idea: "Have a film night for one, with snacks you never buy.", tip: "Phone in another room." },
  { id: null, category: "indoor", idea: "Write a letter to yourself to open next December.", tip: "Seal it and hide it somewhere safe." },
  { id: null, category: "indoor", idea: "Bake something you've never made before.", tip: "It's allowed to come out wonky." },
  { id: null, category: "low-budget-outdoor", idea: "Watch the sunrise somewhere you've never been.", tip: "Bring a flask of tea." },
  { id: null, category: "low-budget-outdoor", idea: "Take a long walk with no plan and no headphones.", tip: "Turn left whenever you feel like it." },
  { id: null, category: "low-budget-outdoor", idea: "Have a picnic in the park with a book.", tip: "One good snack is enough." },
  { id: null, category: "low-budget-outdoor", idea: "Visit a free museum or gallery and pick a favourite piece.", tip: "Sit with it for ten minutes." },
  { id: null, category: "high-budget-outdoor", idea: "Book a table at the place you keep saying you'll try.", tip: "Order dessert first." },
  { id: null, category: "high-budget-outdoor", idea: "Take a one-off class you'd never pick.", tip: "Pottery? Salsa? Painting?" },
  { id: null, category: "high-budget-outdoor", idea: "Get a massage, then go for a slow lunch.", tip: "No rushing anywhere after." },
  { id: null, category: "high-budget-outdoor", idea: "Buy a ticket to a show and go alone.", tip: "Take the good seat." },
];
