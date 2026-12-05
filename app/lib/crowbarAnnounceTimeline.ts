export type LoadingPhase =
  | "sprint"
  | "stall"
  | "dip"
  | "burst"
  | "crawl"
  | "limbo"
  | "finish";

export interface ProgressWaypoint {
  timeMs: number;
  progress: number;
  phase: LoadingPhase;
}

export interface ProgressSample {
  progress: number;
  phase: LoadingPhase;
  done: boolean;
}

export interface CrowbarSpec {
  id: string;
  slot: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  tag: string;
  headline: string;
  pitch: string;
  reality: string;
  /** Exact target point on the 1000x215 crowbar SVG canvas. */
  target: { x: number; y: number };
  /** Diagonal bend point for the blueprint leader line. */
  elbow: { x: number; y: number };
  /** Anchor point where the blueprint leader line meets the card row edge. */
  anchor: { x: number; y: number };
  /** Elapsed time (ms) after entering the specs view at which this callout animates in. */
  revealAtMs: number;
}

/**
 * Technical specifications for a real 24-inch (61 cm) solid 24K gold hexagonal crowbar.
 * Pure 24K gold density is 19.32 g/cm³ (~2.46x forged steel), yielding ~4.25 kg (9.4 lbs)
 * for a standard 3/4" hex 24" wrecking bar (~137 troy oz).
 */
export const CROWBAR_SPECS: readonly CrowbarSpec[] = [
  {
    id: "weight",
    slot: "top-right",
    tag: "FEATHERWEIGHT™ CHASSIS",
    headline: "Ultralight Alpine Alloy",
    pitch: "Effortlessly packable for 12-pitch approaches.",
    reality: "Actual mass: 9.4 lbs (4.25 kg) solid 24K Au · 2.5× heavier than steel.",
    target: { x: 548, y: 110 },
    elbow: { x: 642, y: 16 },
    anchor: { x: 684, y: 2 },
    revealAtMs: 1200,
  },
  {
    id: "claw",
    slot: "top-left",
    tag: "HIGH-STRENGTH PRY CLAW",
    headline: "Butter-Soft 2.5 Mohs Edge",
    pitch: "Engineered to lose every argument with Bow Valley limestone.",
    reality: "Yield: 205 MPa · Bends permanently on the first loose block.",
    target: { x: 192, y: 30 },
    elbow: { x: 222, y: 10 },
    anchor: { x: 234, y: 2 },
    revealAtMs: 6200,
  },
  {
    id: "grip",
    slot: "bottom-left",
    tag: "ZERO-SLIP ERGONOMICS",
    headline: "Mirror-Polished Frictionless Grip",
    pitch: "Tailored for chalk-dusted hands on hanging belays.",
    reality: "Friction coeff: 0.09 · Dropped value: ~$540,000 CAD.",
    target: { x: 356, y: 138 },
    elbow: { x: 294, y: 202 },
    anchor: { x: 284, y: 213 },
    revealAtMs: 11800,
  },
  {
    id: "finish",
    slot: "bottom-right",
    tag: "LOW-PROFILE COATING",
    headline: "Tactical Stealth 24K Finish",
    pitch: "Anti-glare sheen keeps your secret crag off the radar.",
    reality: "Reflectance: 98.4% · Visible from Highway 1 & low-Earth orbit.",
    target: { x: 822, y: 108 },
    elbow: { x: 766, y: 202 },
    anchor: { x: 756, y: 213 },
    revealAtMs: 17600,
  },
];

export const OPENING_CAPTION = "Reticulating ballot splines...";
export const DIP_CAPTION = "Recounting ballots stuck together with climbing chalk...";
export const LIMBO_CAPTIONS = [
  "Waiting for the final ballot to finish the descent...",
  "Double-checking that 99.9% really means 99.9%...",
] as const;
export const COMPLETE_CAPTION = "Ballots certified! Ready to reveal the 2026 Runner-Up.";

export const MIDDLE_CAPTIONS: readonly string[] = [
  "Weighing the solid gold ballot box...",
  "Brushing chalk off hanging chads...",
  "Checking if anyone voted for themselves twice...",
  "Bribing Bow Valley marmots to certify quorum...",
  "Prying loose blocks off the tally sheet...",
  "Converting vote totals from UIAA to Yosemite Decimal...",
  "Resolving close ties via simulated thumb-wrestling...",
  "Consulting ancient guidebooks for tiebreaker precedent...",
  "Untangling 70 meters of paper ballot tape...",
  "Filtering out ballots cast from a hanging belay...",
];

export interface CaptionCue {
  startMs: number;
  endMs: number;
  text: string;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function randRange(random: () => number, min: number, max: number) {
  return min + random() * (max - min);
}

/**
 * Generates a comically erratic ~58-62s vote-counting schedule designed to span
 * the ~23s intro video followed by ~36s of the Golden Crowbar spec sheet:
 * - deceptively brisk opening sprint
 * - awkward dead stall + cheeky recount dip during the video
 * - erratic bursts and stops across the video -> specs handoff
 * - glacial mid-late crawl while all four technical specs animate in
 * - false finish surge + agonizing 99.9% limbo before snapping to 100%
 */
export function buildLoadingSchedule(random: () => number = Math.random): ProgressWaypoint[] {
  const waypoints: ProgressWaypoint[] = [{ timeMs: 0, progress: 0, phase: "sprint" }];
  let t = 0;

  const push = (dtMs: number, progress: number, phase: LoadingPhase) => {
    t += Math.round(dtMs);
    waypoints.push({ timeMs: t, progress: Math.round(progress * 10) / 10, phase });
  };

  // === Segment 1 (~0s - 24s, during intro video) ===
  // 1. Deceptively fast opening sprint (0 -> ~24% in ~3.4s)
  const sprintMid = randRange(random, 10, 14);
  const sprintTop = randRange(random, 22, 27);
  push(randRange(random, 1300, 1700), sprintMid, "sprint");
  push(randRange(random, 1700, 2200), sprintTop, "sprint");

  // 2. Sudden stall, then cheeky recount dip backwards
  push(randRange(random, 4200, 5000), sprintTop + randRange(random, 0.3, 0.9), "stall");
  const dipTarget = Math.max(17, sprintTop - randRange(random, 2.2, 3.8));
  push(randRange(random, 1800, 2300), dipTarget, "dip");
  push(randRange(random, 2400, 3000), dipTarget + 0.2, "stall");

  // 3. Recovery burst & hesitant crawl leading into video finish (~23.25s)
  const videoBurst = randRange(random, 36, 41);
  push(randRange(random, 1600, 2100), videoBurst, "burst");
  push(randRange(random, 3400, 4200), videoBurst + randRange(random, 1.2, 2.4), "crawl");
  const handoff = randRange(random, 46, 51);
  push(randRange(random, 4400, 5200), handoff, "crawl");

  // === Segment 2 (~24s - 60s, during Golden Crowbar technical specs) ===
  // 4. Erratic fits-and-starts bursts while specs #1 and #2 reveal
  const burst1 = randRange(random, 61, 66);
  push(randRange(random, 1600, 2100), burst1, "burst");
  push(randRange(random, 3800, 4600), burst1 + randRange(random, 0.5, 1.2), "stall");

  const burst2 = randRange(random, 73, 77);
  push(randRange(random, 1500, 2000), burst2, "burst");
  push(randRange(random, 3200, 3900), burst2 + randRange(random, 0.6, 1.3), "crawl");

  // 5. Slow mid-late crawl while specs #3 and #4 reveal
  const crawl1 = randRange(random, 82, 85);
  push(randRange(random, 3800, 4500), crawl1, "crawl");
  push(randRange(random, 2800, 3500), crawl1 + randRange(random, 0.7, 1.5), "stall");

  const crawl2 = randRange(random, 89, 92);
  push(randRange(random, 2800, 3500), crawl2, "crawl");

  // 6. Sudden hopeful surge to ~97%
  const surgeTop = randRange(random, 96.4, 97.5);
  push(randRange(random, 1100, 1500), surgeTop, "burst");

  // 7. Comical 99% limbo stretched over ~11s
  push(randRange(random, 2100, 2600), 98.4, "limbo");
  push(randRange(random, 2100, 2700), 99.1, "limbo");
  push(randRange(random, 2000, 2500), 99.6, "limbo");
  push(randRange(random, 1800, 2300), 99.9, "limbo");
  // Agonizing dead freeze at 99.9%
  push(randRange(random, 2900, 3600), 99.9, "limbo");

  // 8. Instant snap to 100%
  push(260, 100, "finish");

  return waypoints;
}

export function getScheduleDurationMs(schedule: readonly ProgressWaypoint[]): number {
  return schedule.length ? schedule[schedule.length - 1].timeMs : 0;
}

/**
 * Samples the current progress percentage and phase at `elapsedMs`.
 */
export function sampleProgress(
  schedule: readonly ProgressWaypoint[],
  elapsedMs: number
): ProgressSample {
  if (!schedule.length) {
    return { progress: 100, phase: "finish", done: true };
  }
  if (elapsedMs <= 0) {
    return { progress: schedule[0].progress, phase: schedule[0].phase, done: false };
  }

  const last = schedule[schedule.length - 1];
  if (elapsedMs >= last.timeMs) {
    return { progress: 100, phase: "finish", done: true };
  }

  for (let i = 1; i < schedule.length; i++) {
    const prev = schedule[i - 1];
    const next = schedule[i];
    if (elapsedMs <= next.timeMs) {
      const span = Math.max(1, next.timeMs - prev.timeMs);
      const rawT = clamp((elapsedMs - prev.timeMs) / span, 0, 1);
      // Bursts and sprints ease out crisply; stalls and limbo creep reluctantly.
      const easedT =
        next.phase === "burst" || next.phase === "sprint" || next.phase === "finish"
          ? 1 - (1 - rawT) ** 3
          : next.phase === "stall" || next.phase === "limbo"
            ? rawT * rawT
            : rawT;

      const value = prev.progress + (next.progress - prev.progress) * easedT;
      return {
        progress: clamp(value, 0, 100),
        phase: next.phase,
        done: false,
      };
    }
  }

  return { progress: 100, phase: "finish", done: true };
}

/**
 * Returns a shuffled copy of the curated vote-counting captions.
 */
export function buildMiddleCaptionPool(random: () => number = Math.random): string[] {
  const pool = [...MIDDLE_CAPTIONS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

const TARGET_CAPTION_DWELL_MS = 5200;

/**
 * Builds contiguous, phase-aligned caption cues directly from `schedule` so every
 * loading message stays on screen for ~4-6 seconds with zero sub-second boundary flashes.
 */
export function buildCaptionSchedule(
  schedule: readonly ProgressWaypoint[],
  random: () => number = Math.random
): CaptionCue[] {
  const finishMs = getScheduleDurationMs(schedule);
  if (finishMs <= 0) {
    return [{ startMs: 0, endMs: Infinity, text: COMPLETE_CAPTION }];
  }

  const pool = buildMiddleCaptionPool(random);
  let poolIndex = 0;
  const nextMiddle = () => pool[poolIndex++ % pool.length] ?? OPENING_CAPTION;

  const dipIndex = schedule.findIndex((w) => w.phase === "dip");
  const limboIndex = schedule.findIndex((w) => w.phase === "limbo");

  const dipStart = dipIndex > 0 ? schedule[dipIndex - 1].timeMs : null;
  // Hold the recount caption through the dip and its immediate post-dip recovery stall.
  const dipEnd =
    dipIndex > 0
      ? (schedule[dipIndex + 1]?.phase === "stall"
          ? schedule[dipIndex + 1].timeMs
          : schedule[dipIndex].timeMs)
      : null;
  const limboStart = limboIndex > 0 ? schedule[limboIndex - 1].timeMs : finishMs;

  const cues: CaptionCue[] = [];
  const pushSpan = (startMs: number, endMs: number, texts: readonly string[]) => {
    const span = endMs - startMs;
    if (span <= 0 || !texts.length) return;
    const step = span / texts.length;
    texts.forEach((text, index) => {
      cues.push({
        startMs: Math.round(startMs + index * step),
        endMs: Math.round(index === texts.length - 1 ? endMs : startMs + (index + 1) * step),
        text,
      });
    });
  };

  if (dipStart !== null && dipEnd !== null && dipStart > 0 && dipEnd < limboStart) {
    // 1. Opening beat + optional middle caption cleanly split before the recount dip
    const preDipSlots = dipStart >= 7000 ? [OPENING_CAPTION, nextMiddle()] : [OPENING_CAPTION];
    pushSpan(0, dipStart, preDipSlots);

    // 2. Recount caption anchored cleanly to the dip + immediate stall
    pushSpan(dipStart, dipEnd, [DIP_CAPTION]);

    // 3. Main vote-counting pool evenly paced at ~5s per caption until 99% limbo
    const middleSpan = limboStart - dipEnd;
    const middleCount = Math.max(1, Math.min(pool.length - poolIndex, Math.round(middleSpan / TARGET_CAPTION_DWELL_MS)));
    const middleTexts = Array.from({ length: middleCount }, () => nextMiddle());
    pushSpan(dipEnd, limboStart, middleTexts);
  } else {
    const mainCount = Math.max(1, Math.round(limboStart / TARGET_CAPTION_DWELL_MS));
    const texts = [OPENING_CAPTION, ...Array.from({ length: Math.max(0, mainCount - 1) }, () => nextMiddle())];
    pushSpan(0, limboStart, texts);
  }

  // 4. Final 99% limbo split evenly across the two limbo captions
  if (finishMs > limboStart) {
    pushSpan(limboStart, finishMs, LIMBO_CAPTIONS);
  }

  // 5. Certified completion caption at 100%
  cues.push({ startMs: finishMs, endMs: Infinity, text: COMPLETE_CAPTION });
  return cues;
}

/**
 * Returns the active SimCity-style status caption for `elapsedMs`.
 */
export function captionAtTime(cues: readonly CaptionCue[], elapsedMs: number): string {
  if (!cues.length) return OPENING_CAPTION;
  if (elapsedMs <= 0) return cues[0].text;
  for (let i = cues.length - 1; i >= 0; i--) {
    if (elapsedMs >= cues[i].startMs) return cues[i].text;
  }
  return cues[0].text;
}
