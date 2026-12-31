import type { Metadata } from "next";
import { ContactLine, LegalPage, Section } from "@/features/legal/Legal";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Proudly Peculiar Place keeps, why, and how to get rid of it.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" intro="What we keep, why we keep it, and how to get rid of it." updated="Last updated 31 December 2026">
      <Section title="The short version">
        <p>
          We keep only what the tools need to work. We don&apos;t sell your data, show ads or use tracking cookies. Your notes, photos and
          boards are private to you unless you choose to share them.
        </p>
      </Section>

      <Section title="Before you sign in">
        <p>
          You can fill a board or write a note without an account. That work stays in your browser, on your device. Nothing reaches us
          until you sign in to save it.
        </p>
      </Section>

      <Section title="When you sign in">
        <p>
          You sign in with Google or with a code we email you. We keep your email address. If you use Google, we also get the name and
          profile picture on your Google account. We never see your Google password.
        </p>
      </Section>

      <Section title="What you make">
        <p>
          Your gratitude notes and the colours you sort them into. Your Gratitude Boards: the layout, your words and a small preview image.
          The photos in your memory bank, which your phone shrinks before they upload. Your Solo Date logs: what you did, your rating and
          up to 2 photos. Any Cover Story issues you organise.
        </p>
        <p>All of it belongs to your account, and our database rules stop anyone else from reading it.</p>
      </Section>

      <Section title="Cover Story">
        <p>
          When you organise an issue, anyone with its invite link can send a letter. Contributors give a name, a letter and up to 3
          photos, and only the organiser sees them. Once the organiser publishes the issue, anyone with its link can read it.
        </p>
      </Section>

      <Section title="Emails">
        <p>
          If you ask us to tell you when a tool opens, we keep your email for that and write when it opens. If you turn on reminders, we
          email you once a week. If you have an account, we also send our newsletter now and then. Every email has a link to stop
          them.
        </p>
      </Section>

      <Section title="Asking for help">
        <p>
          If you write to us through the help form, we keep your message, your email, the page you were on and the kind of phone and
          browser you used, so we can answer you. We reply by email.
        </p>
      </Section>

      <Section title="Who helps us run this">
        <p>
          Supabase stores the database, photos and sign-in, on servers in Frankfurt, Germany. Vercel hosts the site. Google handles Google
          sign-in. Resend sends our emails. Cloudflare Turnstile checks that our forms are filled in by people, not bots. Each of them only
          gets what it needs to do that job.
        </p>
      </Section>

      <Section title="Cookies">
        <p>We use cookies only to keep you signed in. No analytics cookies and no ad cookies.</p>
        <p>
          We count visits ourselves, without cookies: each day we add up how many times each page was opened and which site sent people
          here. Your browser remembers that site until you close the tab, so a visit is counted once. We never record who you are.
        </p>
      </Section>

      <Section title="How long we keep it">
        <p>
          Until you delete it or ask us to. You can delete notes, photos and date logs yourself at any time. If you ask us to delete your
          account, we remove it and everything in it within 30 days.
        </p>
      </Section>

      <Section title="Your rights">
        <p>
          You can ask for a copy of your data, ask us to correct it, or ask us to delete it. Write to us and we&apos;ll reply within 30
          days.
        </p>
      </Section>

      <Section title="Children">
        <p>This site isn&apos;t meant for children under 13. If you think a child has signed up, tell us and we&apos;ll delete the account.</p>
      </Section>

      <Section title="Changes">
        <p>If this page changes, we&apos;ll update the date at the top. If it&apos;s a big change, we&apos;ll email everyone with an account.</p>
      </Section>

      <Section title="Questions">
        <ContactLine />
      </Section>
    </LegalPage>
  );
}
