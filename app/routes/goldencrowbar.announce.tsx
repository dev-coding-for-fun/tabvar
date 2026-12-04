import { useCallback, useEffect, useRef, useState } from "react";
import {
  data,
  isRouteErrorResponse,
  Link,
  useLoaderData,
  useRouteError,
  type HeadersFunction,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "react-router";
import { Alert, Button, Container, Stack } from "@mantine/core";
import {
  IconMaximize,
  IconMedal,
  IconMinimize,
  IconPlayerTrackNext,
  IconRefresh,
  IconTrophy,
  IconVolume,
  IconVolumeOff,
} from "@tabler/icons-react";
import nomineeCopy from "../../docs/golden-crowbar-2026-nominees.md?raw";
import { GoldConfetti } from "~/components/GoldConfetti";
import { GoldenCrowbarBlueprint } from "~/components/GoldenCrowbarBlueprint";
import {
  buildLoadingSchedule,
  buildMiddleCaptionPool,
  OPENING_CAPTION,
  sampleProgress,
  selectStatusCaption,
  type LoadingPhase,
  type ProgressSample,
} from "~/lib/crowbarAnnounceTimeline";
import { requireUser } from "~/lib/auth.server";
import { getDB } from "~/lib/db";
import "~/styles/goldencrowbar-announce.css";

const CAMPAIGN_NAME = "2026 Golden Crowbar Award";
const INTRO_VIDEO_SRC = "/crowbar2026.mp4";
/** Fallback ceiling (ms) in case the intro video fails to fire `ended` in a headless/offline client. */
const VIDEO_FALLBACK_MS = 26000;

// Match the editorial nominee list used by /goldencrowbar so removed/ineligible rows cannot surface.
const [, ...nomineeSections] = nomineeCopy.split(/^## /m);
const NOMINEE_DESCRIPTIONS = new Map(
  nomineeSections.map((section) => {
    const [name, ...description] = section.trim().split("\n");
    return [name.trim(), description.join("\n").trim()] as const;
  })
);

export interface AnnounceFinalist {
  id: number;
  name: string;
  description: string;
}

type RevealStage = "loading" | "ready" | "runnerUp" | "winner";
type LoadingMediaView = "video" | "specs";

const NON_ADVANCE_KEYS = new Set([
  "Escape",
  "Tab",
  "Shift",
  "Control",
  "Alt",
  "Meta",
  "CapsLock",
  "NumLock",
  "ScrollLock",
  "ArrowLeft",
  "ContextMenu",
  "PrintScreen",
  "Pause",
]);

function isFunctionKey(key: string): boolean {
  return /^F([1-9]|1[0-2])$/.test(key);
}

export const meta: MetaFunction = () => [
  { title: "Golden Crowbar 2026 — Winner Announcement · TABVAR" },
  { name: "robots", content: "noindex, nofollow" },
];

export const headers: HeadersFunction = () => ({ "Cache-Control": "private, no-store" });

export async function loader(args: LoaderFunctionArgs) {
  const user = await requireUser(args);
  if (user.role !== "admin") throw new Response("Forbidden", { status: 403 });

  const db = getDB(args.context);
  const campaign = await db
    .selectFrom("campaign")
    .select(["id", "name"])
    .where("name", "=", CAMPAIGN_NAME)
    .executeTakeFirst();

  if (!campaign) throw new Response("Campaign not found", { status: 404 });

  const ranked = await db
    .selectFrom("campaign_candidate as candidate")
    .leftJoin("vote", (join) =>
      join
        .onRef("vote.campaign_candidate_id", "=", "candidate.id")
        .onRef("vote.campaign_id", "=", "candidate.campaign_id")
    )
    .select(["candidate.id", "candidate.name", db.fn.count<number>("vote.uid").as("votes")])
    .where("candidate.campaign_id", "=", campaign.id)
    .groupBy(["candidate.id", "candidate.name"])
    .orderBy("votes", "desc")
    .orderBy("candidate.name")
    .execute();

  // Prefer eligible nominees from the published ballot; fall back to all campaign candidates if needed.
  const eligible = ranked.filter((candidate) => NOMINEE_DESCRIPTIONS.has(candidate.name));
  const pool = eligible.length > 0 ? eligible : ranked;

  const toFinalist = (candidate?: (typeof pool)[number]): AnnounceFinalist | null =>
    candidate
      ? {
          id: candidate.id,
          name: candidate.name,
          description: NOMINEE_DESCRIPTIONS.get(candidate.name) ?? "",
        }
      : null;

  return data(
    {
      campaignName: campaign.name,
      winner: toFinalist(pool[0]),
      runnerUp: toFinalist(pool[1]),
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

/** Renders editorial markdown descriptions with topo links styled as warm stage highlights. */
function StageDescription({ text }: { text: string }) {
  if (!text) return null;
  const parts = text.split(/(\[[^\]]+\]\(https:\/\/app\.tabvar\.org\/topos[^)]+\))/g);
  return (
    <p className="announce-winner-desc">
      {parts.map((part, index) => {
        const match = /^\[([^\]]+)\]\((https:\/\/app\.tabvar\.org\/topos[^)]+)\)$/.exec(part);
        return match ? (
          <span key={index} className="announce-route-highlight">
            {match[1]}
          </span>
        ) : (
          part
        );
      })}
    </p>
  );
}

function phaseLabel(phase: LoadingPhase, done: boolean): string {
  if (done || phase === "finish") return "TALLY CERTIFIED";
  if (phase === "dip") return "RECOUNT IN PROGRESS";
  if (phase === "limbo") return "FINAL VERIFICATION";
  if (phase === "stall") return "RESOLVING BALLOT FRICTION";
  return "TABULATING VOTES";
}

interface LoadingFrameState {
  elapsedMs: number;
  specsElapsedMs: number;
  sample: ProgressSample;
  caption: string;
}

const INITIAL_LOADING_FRAME: LoadingFrameState = {
  elapsedMs: 0,
  specsElapsedMs: 0,
  sample: { progress: 0, phase: "sprint", done: false },
  caption: OPENING_CAPTION,
};

export default function GoldenCrowbarAnnounce() {
  const { winner, runnerUp } = useLoaderData<typeof loader>();
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const elapsedMsRef = useRef(0);
  const specsStartMsRef = useRef<number | null>(null);

  const [stage, setStage] = useState<RevealStage>("loading");
  const [mediaView, setMediaView] = useState<LoadingMediaView>("video");
  const [isMuted, setIsMuted] = useState(false);
  const [runId, setRunId] = useState(0);
  const [frameState, setFrameState] = useState<LoadingFrameState>(INITIAL_LOADING_FRAME);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const firstRevealStage: RevealStage = runnerUp ? "runnerUp" : "winner";

  const switchToSpecs = useCallback(() => {
    if (specsStartMsRef.current === null) {
      specsStartMsRef.current = elapsedMsRef.current;
    }
    setMediaView("specs");
  }, []);

  const advanceStage = useCallback(() => {
    setStage((current) => {
      if (current === "ready") return firstRevealStage;
      if (current === "runnerUp") return "winner";
      return current;
    });
  }, [firstRevealStage]);

  const stepBackStage = useCallback(() => {
    setStage((current) => {
      if (current === "winner") return runnerUp ? "runnerUp" : "ready";
      if (current === "runnerUp") return "ready";
      return current;
    });
  }, [runnerUp]);

  const replay = useCallback(() => {
    elapsedMsRef.current = 0;
    specsStartMsRef.current = null;
    setFrameState(INITIAL_LOADING_FRAME);
    setMediaView("video");
    setStage("loading");
    setRunId((id) => id + 1);
  }, []);

  const skipToReady = useCallback(() => {
    if (specsStartMsRef.current === null) {
      specsStartMsRef.current = 0;
    }
    setMediaView("specs");
    setFrameState((prev) => ({
      elapsedMs: prev.elapsedMs,
      specsElapsedMs: prev.specsElapsedMs,
      sample: { progress: 100, phase: "finish", done: true },
      caption: selectStatusCaption({ progress: 100, phase: "finish", done: true }, prev.elapsedMs, []),
    }));
    setStage("ready");
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && video.paused) {
      void video.play().catch(() => {});
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = rootRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by browser policy; ignore quietly.
    }
  }, []);

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  // Autoplay the intro video with sound when allowed; fall back to muted playback if blocked.
  useEffect(() => {
    if (stage !== "loading" || mediaView !== "video") return;
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    video.currentTime = 0;
    video.muted = false;

    const startPlayback = async () => {
      try {
        await video.play();
        if (!cancelled) setIsMuted(false);
      } catch {
        if (cancelled) return;
        video.muted = true;
        setIsMuted(true);
        try {
          await video.play();
        } catch {
          // If playback is completely unavailable, fall through to the crowbar specs.
          if (!cancelled) switchToSpecs();
        }
      }
    };

    void startPlayback();

    return () => {
      cancelled = true;
      video.pause();
    };
  }, [stage, mediaView, runId, switchToSpecs]);

  // Build randomized ~1 minute schedule on client mount / replay and pause at 100% ("ready").
  useEffect(() => {
    if (stage !== "loading") return;

    const schedule = buildLoadingSchedule();
    const captionPool = buildMiddleCaptionPool();

    let frame = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsedMs = now - start;
      elapsedMsRef.current = elapsedMs;

      // Safety fallback if the video never fired `ended` (e.g. stalled/headless).
      const video = videoRef.current;
      if (
        specsStartMsRef.current === null &&
        elapsedMs >= VIDEO_FALLBACK_MS &&
        (!video || video.ended || video.paused)
      ) {
        specsStartMsRef.current = elapsedMs;
        setMediaView("specs");
      }

      const sample = sampleProgress(schedule, elapsedMs);
      const caption = selectStatusCaption(sample, elapsedMs, captionPool);
      const specsElapsedMs =
        specsStartMsRef.current === null ? 0 : Math.max(0, elapsedMs - specsStartMsRef.current);
      setFrameState({ elapsedMs, specsElapsedMs, sample, caption });

      if (sample.done) {
        if (specsStartMsRef.current === null) {
          specsStartMsRef.current = elapsedMs;
          setMediaView("specs");
        }
        // Pause at 100% and wait for a keystroke or click.
        setStage("ready");
        return;
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [stage, runId]);

  // Presenter keyboard shortcuts & keystroke-to-advance when paused at 100% or on Runner-Up.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;

      const lower = event.key.toLowerCase();
      if (lower === "f") {
        event.preventDefault();
        void toggleFullscreen();
        return;
      }
      if (lower === "r") {
        event.preventDefault();
        replay();
        return;
      }
      if (lower === "m" && stage === "loading" && mediaView === "video") {
        event.preventDefault();
        toggleMute();
        return;
      }
      if (event.code === "ArrowLeft" && stage !== "loading") {
        event.preventDefault();
        stepBackStage();
        return;
      }
      if (lower === "s" && stage === "loading") {
        event.preventDefault();
        skipToReady();
        return;
      }

      // Avoid double-handling when a presenter control button is focused and activated via keyboard.
      if (event.target instanceof HTMLButtonElement && event.target.classList.contains("announce-ctrl-btn")) {
        return;
      }

      if (
        (stage === "ready" || stage === "runnerUp") &&
        !NON_ADVANCE_KEYS.has(event.key) &&
        !isFunctionKey(event.key)
      ) {
        event.preventDefault();
        advanceStage();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stage, mediaView, advanceStage, stepBackStage, toggleFullscreen, replay, skipToReady, toggleMute]);

  const { specsElapsedMs, sample, caption } = frameState;

  const formattedPct = sample.done
    ? "100%"
    : sample.progress >= 98
      ? `${sample.progress.toFixed(1)}%`
      : `${Math.floor(sample.progress)}%`;

  const showLoadingScreen = stage === "loading" || stage === "ready";

  return (
    <div ref={rootRef} className="announce-root">
      {stage === "winner" && <GoldConfetti />}

      <header className="announce-header">
        <div className="announce-kicker">
          <IconTrophy size={16} />
          <span>TABVAR Community Award</span>
        </div>
        <h1 className="announce-title">Golden Crowbar 2026</h1>
        <p className="announce-subtitle">
          {showLoadingScreen
            ? mediaView === "video" && stage === "loading"
              ? "Official Vote Tabulation Engine · Pre-Show Briefing"
              : "Official Vote Tabulation Engine · Precision Spec Preview"
            : "2026 Award Ceremony"}
        </p>
      </header>

      <main className="announce-main">
        {showLoadingScreen && (
          <>
            {stage === "loading" && mediaView === "video" ? (
              <div className="announce-video-card">
                <div className="announce-blueprint-meta" aria-hidden="true">
                  <span>TRANSMISSION // GC-2026-INTRO</span>
                  <span>LIVE VOTE TABULATION IN PROGRESS</span>
                </div>
                <div className="announce-video-stage">
                  {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
                  <video
                    ref={videoRef}
                    className="announce-video"
                    src={INTRO_VIDEO_SRC}
                    playsInline
                    preload="auto"
                    onEnded={switchToSpecs}
                    onError={switchToSpecs}
                  />
                  {isMuted && (
                    <button
                      type="button"
                      className="announce-unmute-pill"
                      onClick={toggleMute}
                    >
                      <IconVolumeOff size={18} />
                      Click or press M for sound
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <GoldenCrowbarBlueprint elapsedMs={specsElapsedMs} revealAll={stage === "ready"} />
            )}

            <section className="announce-telemetry" aria-label="Vote counting progress">
              <div className="announce-progress-head">
                <span
                  className={`announce-phase-pill${sample.done ? " is-done" : sample.phase === "dip" ? " is-dip" : ""}`}
                >
                  {phaseLabel(sample.phase, sample.done)}
                </span>
                <span className="announce-pct" aria-live="off">
                  {formattedPct}
                </span>
              </div>

              <div
                className="announce-bar-track"
                role="progressbar"
                aria-label="Vote counting progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(sample.progress)}
              >
                <div
                  className={`announce-bar-fill${sample.done ? " is-done" : ""}`}
                  style={{ width: `${sample.progress}%` }}
                />
              </div>

              <div className="announce-bar-ticks" aria-hidden="true">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>

              <div
                className={`announce-status-box${stage === "ready" ? " is-ready" : ""}`}
                role="status"
                aria-live="polite"
              >
                <span className={`announce-beacon${sample.done ? " is-done" : ""}`} aria-hidden="true" />
                <p key={stage === "ready" ? "ready" : caption} className="announce-caption">
                  {stage === "ready"
                    ? "Ballots certified! Press any key or click to reveal the 2026 Runner-Up."
                    : caption}
                </p>
              </div>
            </section>

            {stage === "ready" && (
              <button
                type="button"
                className="announce-stage-overlay"
                onClick={advanceStage}
                aria-label="Press any key or click to reveal the 2026 Runner-Up"
              />
            )}
          </>
        )}

        {stage === "runnerUp" && runnerUp && (
          <>
            <section className="announce-reveal-card is-runner-up" aria-label="2026 Runner-Up">
              <span className="announce-reveal-badge is-runner-up">
                <IconMedal size={18} />
                2026 Runner-Up
              </span>
              <h2 className="announce-winner-name is-runner-up">{runnerUp.name}</h2>
              <StageDescription text={runnerUp.description} />
            </section>
            <button
              type="button"
              className="announce-stage-overlay"
              onClick={advanceStage}
              aria-label="Press any key or click to reveal the 2026 Winner"
            />
          </>
        )}

        {stage === "winner" && winner && (
          <section className="announce-reveal-card is-winner" aria-label="2026 Golden Crowbar Winner">
            <span className="announce-reveal-badge is-winner">
              <IconTrophy size={18} />
              2026 Golden Crowbar Winner
            </span>
            <div className="announce-trophy-row">
              <h2 className="announce-winner-name is-winner">{winner.name}</h2>
            </div>
            <StageDescription text={winner.description} />
          </section>
        )}

        {stage === "winner" && !winner && (
          <section className="announce-reveal-card is-runner-up">
            <h2 className="announce-winner-name is-runner-up">No nominees found</h2>
          </section>
        )}
      </main>

      <footer className="announce-footer">
        <div className="announce-hint">
          {stage === "loading" && "Counting every last chalk-dusted ballot…"}
          {stage === "ready" && "Press any key or Click anywhere to reveal the 2026 Runner-Up"}
          {stage === "runnerUp" && "Press any key or Click anywhere to reveal the 2026 Winner"}
          {stage === "winner" && "Congratulations to all 2026 Golden Crowbar nominees!"}
        </div>

        <div className="announce-controls">
          {stage === "loading" && mediaView === "video" && (
            <>
              <button
                type="button"
                className="announce-ctrl-btn"
                onClick={toggleMute}
                title="Toggle sound (M)"
              >
                {isMuted ? <IconVolumeOff size={15} /> : <IconVolume size={15} />}
                {isMuted ? "Unmute" : "Mute"}
              </button>
              <button
                type="button"
                className="announce-ctrl-btn"
                onClick={switchToSpecs}
                title="Skip straight to crowbar specs"
              >
                <IconPlayerTrackNext size={15} />
                Specs
              </button>
            </>
          )}
          {stage === "loading" && (
            <button
              type="button"
              className="announce-ctrl-btn"
              onClick={skipToReady}
              title="Skip to 100% ready (S)"
            >
              <IconPlayerTrackNext size={15} />
              Skip
            </button>
          )}
          <button
            type="button"
            className="announce-ctrl-btn"
            onClick={replay}
            title="Replay announcement (R)"
          >
            <IconRefresh size={15} />
            Replay
          </button>
          <button
            type="button"
            className="announce-ctrl-btn"
            onClick={() => void toggleFullscreen()}
            title="Toggle fullscreen (F)"
          >
            {isFullscreen ? <IconMinimize size={15} /> : <IconMaximize size={15} />}
            {isFullscreen ? "Exit" : "Fullscreen"}
          </button>
        </div>
      </footer>
    </div>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();
  const isForbidden = isRouteErrorResponse(error) && error.status === 403;
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <Container size="sm" py="xl">
      <Stack gap="md">
        <Alert
          color={isForbidden ? "yellow" : "red"}
          title={
            isForbidden
              ? "Administrator access required"
              : isNotFound
                ? "Campaign not found"
                : "Unable to load announcement"
          }
        >
          {isForbidden
            ? "The 2026 Golden Crowbar announcement screen is restricted to TABVAR administrators."
            : isNotFound
              ? "The 2026 Golden Crowbar campaign could not be found."
              : "An unexpected error occurred while loading the announcement."}
        </Alert>
        <div>
          <Button component={Link} to="/goldencrowbar" variant="default">
            Back to Golden Crowbar
          </Button>
        </div>
      </Stack>
    </Container>
  );
}
