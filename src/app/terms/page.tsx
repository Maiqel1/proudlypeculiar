import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, LegalPage, Section } from "@/features/legal/Legal";

export const metadata: Metadata = {
  title: "Terms",
  description: "The deal for using Proudly Peculiar Place.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms" intro="The deal for using Proudly Peculiar Place, kept short." updated="Last updated 22 December 2026">
      <Section title="Using the site">
        <p>
          The tools are free to use. You need an account to save your work. Keep your sign-in to yourself, because you&apos;re responsible
          for what&apos;s posted from your account.
        </p>
      </Section>

      <Section title="What you make is yours">
        <p>
          Your notes, photos, boards and letters stay yours. You let us store them and show them to the people you choose, only so the
          tools work. We don&apos;t use them for anything else. How we look after them is on the{" "}
          <Link href="/privacy" className="font-bold text-accent underline decoration-2 underline-offset-4">
            privacy page
          </Link>
          .
        </p>
      </Section>

      <Section title="Be kind">
        <p>
          Don&apos;t post anything illegal, hateful or meant to hurt someone, or photos you don&apos;t have the right to share. Don&apos;t
          try to break the site or get into other people&apos;s accounts. We may remove posts or close accounts that do.
        </p>
      </Section>

      <Section title="Cover Story">
        <p>
          Organisers are responsible for who they invite and what they publish. When you send a letter, you let the organiser put it and
          your photos in their issue. Some Cover Story features will cost money, and we&apos;ll always show the price before you pay.
        </p>
      </Section>

      <Section title="No guarantees">
        <p>
          We work hard to keep the site running and your work safe, but it comes as it is. Keep your own copy of anything precious, like
          the image of your board. As far as the law allows, we aren&apos;t liable for losses caused by downtime or lost data.
        </p>
      </Section>

      <Section title="Changes">
        <p>We may update these terms. We&apos;ll change the date at the top, and email everyone with an account about big changes.</p>
      </Section>

      <Section title="Questions">
        <ContactLine />
      </Section>
    </LegalPage>
  );
}
