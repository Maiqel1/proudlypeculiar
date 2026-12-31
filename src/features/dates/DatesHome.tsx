"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useAnimate, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { DateJarObj } from "@/components/objects/DateJarObj";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Stamp } from "@/components/ui/Stamp";
import { SignInSheet } from "@/features/auth/SignInSheet";
import { useGate } from "@/features/auth/Gate";
import { cn } from "@/lib/cn";
import { PAPER } from "@/lib/palette";
import { supabaseConfigured } from "@/lib/supabase/client";
import { useShake } from "@/lib/useShake";
import { DATE_CATEGORIES, DATE_CATEGORY_IDS, STARTER_IDEAS, type DateCategory, type DateIdea } from "./model";
import { OwnIdeasSheet } from "./OwnIdeas";
import { ScrollCard } from "./ScrollCard";
import { acceptIdea, addIdea, listIdeas, removeIdea } from "./store";

type Filter = DateCategory | "any";

function pick(ideas: DateIdea[], filter: Filter, not?: DateIdea | null) {
  const pool = ideas.filter((i) => (filter === "any" || i.category === filter) && i !== not);
  const from = pool.length ? pool : ideas;
  return from[Math.floor(Math.random() * from.length)] ?? null;
}

function Burst() {
  return (
    <motion.svg
      viewBox="0 0 300 300"
      aria-hidden="true"
      className="pointer-events-none absolute top-[60px] left-1/2 -ml-[180px] size-[360px]"
      initial={{ scale: 0.3, opacity: 1 }}
      animate={{ scale: 1.4, opacity: 0 }}
      transition={{ duration: 1.1, ease: "easeOut" }}
    >
      <g stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7">
        <path d="M150 20V56M150 244V280M20 150H56M244 150H280M58 58l26 26M216 216l26 26M242 58l-26 26M84 216l-26 26" />
      </g>
    </motion.svg>
  );
}

export function DatesHome() {
  const gate = useGate();
  const userId = gate.session.status === "in" ? gate.session.user.id : null;
  const reduced = useReducedMotion();
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [ideas, setIdeas] = useState<DateIdea[]>(STARTER_IDEAS);
  const [filter, setFilter] = useState<Filter>("any");
  const [shown, setShown] = useState<DateIdea | null>(null);
  const [draw, setDraw] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [signIn, setSignIn] = useState(false);
  const [adding, setAdding] = useState(false);
  const sessionReady = gate.session.status !== "loading";

  useEffect(() => {
    if (!sessionReady) return;
    let alive = true;
    listIdeas()
      .then((list) => alive && setIdeas(list))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [sessionReady, userId]);

  function openAdding() {
    if (gate.require({ title: "Sign in to add your own", reason: "Your ideas are saved to your account and go in the jar with ours.", next: "/dates", then: () => setAdding(true) }))
      setAdding(true);
  }

  async function pull() {
    if (busy) return;
    if (!gate.require({ title: "Sign in to pull a date", reason: "Your dates are saved to your account, so you can log how they went later.", next: "/dates" })) return;
    setBusy(true);
    if (!reduced && scope.current) {
      await animate(scope.current, { rotate: [0, -9, 9, -7, 6, -3, 0], y: [0, -6, 0, -4, 0] }, { duration: 0.6, ease: "easeInOut" });
    }
    setAccepted(false);
    setShown((cur) => pick(ideas, filter, cur));
    setDraw((d) => d + 1);
    setBusy(false);
  }

  const askForMotion = useShake(() => {
    if (!shown) void pull();
  });

  async function shakeButton() {
    await askForMotion();
    await pull();
  }

  async function accept() {
    if (!shown) return;
    setBusy(true);
    try {
      await acceptIdea(shown, userId);
      setAccepted(true);
      if (!userId && supabaseConfigured) window.setTimeout(() => setSignIn(true), 1200);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-x-16 lg:pb-12">
        <h1 className="display mt-3 text-[40px] sm:text-[52px] lg:col-start-1 lg:row-start-1 lg:self-end lg:text-[64px] xl:text-[76px]">
          Fancy a date
          <br />
          with yourself?
        </h1>

        <div className="mt-2.5 grid h-[min(400px,46dvh)] place-items-center lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:mt-0 lg:self-center lg:h-[min(620px,calc(100dvh_-_170px))]">
          <button
            type="button"
            onClick={() => void shakeButton()}
            aria-label="Shake the jar for a date idea"
            className="h-full max-h-[336px] w-auto lg:max-h-none"
          >
            <div ref={scope} className="h-full origin-[50%_90%]">
              <div className="h-full origin-[50%_90%] motion-safe:animate-rattle">
                <DateJarObj className="h-full w-auto" />
              </div>
            </div>
          </button>
        </div>

        <div
          className="flex flex-wrap gap-2 lg:col-start-1 lg:row-start-2 lg:mt-8 lg:max-w-[520px]"
          role="group"
          aria-label="What kind of date"
        >
          {(["any", ...DATE_CATEGORY_IDS] as Filter[]).map((id) => {
            const on = filter === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(id)}
                className={cn(
                  "flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-bold transition-transform duration-200 ease-spring active:scale-95",
                  on ? "border-ink bg-ink text-white" : "border-line bg-card text-ink",
                )}
              >
                {id !== "any" && <span className="size-2.5 rounded-full" style={{ background: PAPER[DATE_CATEGORIES[id].color] }} />}
                {id === "any" ? "Surprise me" : DATE_CATEGORIES[id].label}
              </button>
            );
          })}
        </div>

        <div className="mt-auto flex flex-col gap-2 pt-8 pb-[max(24px,env(safe-area-inset-bottom))] lg:col-start-1 lg:row-start-3 lg:mt-0 lg:max-w-[460px] lg:pb-0">
          <Button variant="ink" size="lg" block onClick={() => void shakeButton()} disabled={busy}>
            Shake for a date
          </Button>
          <div className="flex justify-center gap-2">
            <ButtonLink href="/dates/log" variant="link" size="md">
              Your dates
            </ButtonLink>
            <Button variant="link" size="md" onClick={openAdding}>
              Add your own idea
            </Button>
          </div>
        </div>
      </div>

      <Dialog.Root open={shown !== null} onOpenChange={(o) => !o && setShown(null)}>
        <AnimatePresence>
          {shown && (
            <Dialog.Portal forceMount>
              <Dialog.Content asChild forceMount aria-describedby={undefined}>
                <motion.div
                  className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ink text-white focus:outline-none"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="relative mx-auto flex w-full max-w-[460px] flex-1 flex-col">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[60px] left-1/2 -ml-[200px] h-[340px] w-[400px] rounded-full"
                      style={{
                        background: "radial-gradient(closest-side, rgba(59,91,255,.6), rgba(59,91,255,0))",
                      }}
                    />
                    {!reduced && <Burst key={`b-${draw}`} />}
                    <Dialog.Title className="sr-only">Your date idea</Dialog.Title>
                    <div className="relative mx-[30px] mt-[max(110px,14dvh)]">
                      <ScrollCard category={shown.category} idea={shown.idea} tip={shown.tip} drawKey={draw} />
                      {accepted && (
                        <div className="absolute -right-2 -bottom-9">
                          <Stamp className="bg-ink" onDark>
                            IT&apos;S A DATE
                          </Stamp>
                        </div>
                      )}
                    </div>
                    <div className="relative mt-auto flex flex-col gap-2.5 px-6 pt-14 pb-[max(24px,env(safe-area-inset-bottom))]">
                      {accepted ? (
                        <>
                          <p className="text-center text-[14px] font-semibold text-white/75">Go and enjoy it. Come back after to log it.</p>
                          <ButtonLink href="/dates/log" variant="white" size="lg" block>
                            See your dates
                          </ButtonLink>
                          <Dialog.Close asChild>
                            <Button variant="outline-dark" size="md" block>
                              Close
                            </Button>
                          </Dialog.Close>
                        </>
                      ) : (
                        <>
                          <Button variant="white" size="lg" block onClick={() => void accept()} disabled={busy}>
                            It&apos;s a date
                          </Button>
                          <Button
                            variant="outline-dark"
                            size="md"
                            block
                            onClick={() => {
                              setShown((cur) => pick(ideas, filter, cur));
                              setDraw((d) => d + 1);
                            }}
                          >
                            Put it back, pull another
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>
              </Dialog.Content>
            </Dialog.Portal>
          )}
        </AnimatePresence>
      </Dialog.Root>

      <OwnIdeasSheet
        open={adding}
        onOpenChange={setAdding}
        ideas={ideas}
        onAdd={async (input) => {
          const made = await addIdea(input);
          setIdeas((cur) => [...cur, made]);
        }}
        onRemove={async (idea) => {
          await removeIdea(idea);
          setIdeas((cur) => cur.filter((i) => i.id !== idea.id));
        }}
      />
      {gate.sheet}
      <SignInSheet
        open={signIn}
        onOpenChange={setSignIn}
        title="Keep your dates"
        reason="Sign in so your dates are saved and you can log them with photos later. Until then they stay on this phone."
      />
    </>
  );
}
