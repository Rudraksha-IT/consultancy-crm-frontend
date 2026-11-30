"use client";

import clsx from "clsx";
import { useState } from "react";

import { useDates } from "@/components/features/shell/dateDisplay";
import { Button } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/useToast";
import { CLOCK_TEXT as TEXT } from "@/constants/clock";
import { ClockRefusedError, clockIn, clockOut, type MyClock, updatingOr } from "@/lib/api";
import { durationText, elapsedMinutes, officeTime } from "@/lib/clock";

import { useMyClock } from "./useMyClock";

/**
 * The small clock on the right of the Home greeting (spec 103): whether I'm clocked in and for
 * how long, and Clock in or Clock out, from any network (ADR 0028). Nothing else (UI revamp 07):
 * my month opens from My working hours, in your menu. Every time shown comes from the server.
 * Shown for every Role while Clock-in is on.
 */
export function HomeClock() {
  const { state, show, sinceAnswerMs } = useMyClock();
  if (state.status === "loading") return null;
  if (state.status === "failed") return <p className="text-small text-ink-2">{TEXT.loadFailed}</p>;
  return <ClockCard clock={state.clock} sinceAnswerMs={sinceAnswerMs} onAnswer={show} />;
}

type ClockCardProps = {
  clock: MyClock;
  sinceAnswerMs: number;
  onAnswer: (clock: MyClock) => void;
};

/**
 * What's going on, then Clock in or out. On a phone it is a rounded box: the status on top and a
 * compact button under the words, never a bar across the screen.
 */
function ClockCard({ clock, sinceAnswerMs, onAnswer }: ClockCardProps) {
  const dates = useDates();
  const { isSending, act } = useClockAction(onAnswer);
  const look = lookOf(clock, sinceAnswerMs, dates.date);
  const action = actionOf(clock);
  return (
    <div
      role="region"
      aria-label={TEXT.region}
      className="rounded-pill border-rule max-phone:rounded-clock max-phone:bg-paper max-phone:w-full max-phone:grid max-phone:grid-cols-[auto_minmax(0,1fr)] max-phone:gap-x-3 max-phone:gap-y-2 max-phone:px-3 max-phone:py-2.5 flex max-w-full flex-wrap items-center gap-3 border py-1.5 pr-1.5 pl-3.5"
    >
      <span
        className={clsx(
          "max-phone:col-start-1 max-phone:row-start-1 grid",
          TONE_CLASSES[look.tone],
        )}
      >
        <Icon name="clock" size="lg" />
      </span>
      <div className="text-small text-ink-2 max-phone:col-start-2 max-phone:row-start-1 grid min-w-0 flex-1 basis-auto gap-px">
        <b className={TITLE_CLASSES[look.tone]}>{look.title}</b>
        <span>{look.line}</span>
      </div>
      {/* The button is a pill on every width, like the card it sits in (owner, 2026-11-27). */}
      <span
        data-clock-action=""
        className="max-phone:col-start-2 max-phone:row-start-2 max-phone:block max-phone:justify-self-start max-phone:*:px-4 *:rounded-pill contents"
      >
        <Button
          size="sm"
          variant={look.isPrimary ? "primary" : "secondary"}
          icon={action.icon}
          isLoading={isSending}
          onClick={() => void act(action.kind)}
        >
          {action.label}
        </Button>
      </span>
    </div>
  );
}

type Action = { kind: "in" | "out"; label: string; icon: IconName };

function actionOf(clock: MyClock): Action {
  return clock.open === null
    ? { kind: "in", label: TEXT.clockIn, icon: "clock" }
    : { kind: "out", label: TEXT.clockOut, icon: "logout" };
}

/** Clock in or out, then say so; a refusal says the server's own short reason. */
function useClockAction(onAnswer: (clock: MyClock) => void) {
  const { showToast } = useToast();
  const dates = useDates();
  const [isSending, setIsSending] = useState(false);

  async function send(kind: Action["kind"]): Promise<string> {
    if (kind === "out") {
      const answer = await clockOut();
      onAnswer(answer.clock);
      return TEXT.clockedOut(officeTime(answer.clock.now), durationText(answer.minutes));
    }
    const answer = await clockIn();
    onAnswer(answer.clock);
    const marked = answer.markedNotClockedOut;
    const note = marked === null ? "" : TEXT.markedNotOut(dates.date(marked));
    return `${TEXT.clockedIn(officeTime(answer.clock.now))}${note}`;
  }

  async function act(kind: Action["kind"]): Promise<void> {
    setIsSending(true);
    try {
      showToast(await send(kind));
    } catch (error) {
      showToast(
        error instanceof ClockRefusedError ? error.message : updatingOr(error, TEXT.failed),
      );
    }
    setIsSending(false);
  }

  return { isSending, act };
}

const TONE_CLASSES = { good: "text-good", warn: "text-warn", quiet: "text-ink-3" } as const;
const TITLE_CLASSES = { good: "text-ink", warn: "text-warn", quiet: "text-ink" } as const;

type Look = {
  tone: keyof typeof TONE_CLASSES;
  title: string;
  line: string;
  isPrimary: boolean;
};

function lookOf(clock: MyClock, sinceAnswerMs: number, date: (iso: string) => string): Look {
  if (clock.open !== null) {
    const minutes = elapsedMinutes(clock.open.clockedInAt, clock.now, sinceAnswerMs);
    return {
      tone: "good",
      title: TEXT.inSince(officeTime(clock.open.clockedInAt)),
      line: durationText(minutes),
      isPrimary: false,
    };
  }
  if (clock.forgottenDay !== null) {
    return {
      tone: "warn",
      title: TEXT.forgotten(date(clock.forgottenDay)),
      line: TEXT.adminCanFix,
      isPrimary: true,
    };
  }
  return closedLook(clock);
}

function closedLook(clock: MyClock): Look {
  if (clock.lastOut === null) {
    return { tone: "quiet", title: TEXT.notIn, line: TEXT.clockInWhenYouStart, isPrimary: true };
  }
  return {
    tone: "quiet",
    title: TEXT.outAt(officeTime(clock.lastOut)),
    line: TEXT.today(durationText(clock.todayMinutes)),
    isPrimary: false,
  };
}
