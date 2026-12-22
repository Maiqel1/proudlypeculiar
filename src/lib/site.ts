export const SITE = {
  name: "Proudly Peculiar Place",
  domain: "proudlypeculiar.org",
  email: "michaelolowe321@gmail.com",
  verse: "1 Peter 2:9",
  intro: "A little corner of the internet for counting blessings, keeping memories and being kind to yourself.",
  about:
    "We're a community of people learning to be grateful out loud — to notice the small mercies, celebrate each other, and be unapologetically ourselves.",
  instagramHandle: null as string | null,
  whatsapp: "2347065049084",
};

export function whatsappLink(text: string) {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
}

export function instagramUrl() {
  return SITE.instagramHandle ? `https://instagram.com/${SITE.instagramHandle}` : "https://instagram.com/";
}

export function instagramLabel() {
  return SITE.instagramHandle ? `Follow @${SITE.instagramHandle}` : "Follow us on Instagram";
}
