"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import AerisCanvas from "./AerisCanvas";
import BookingModals, { type ActiveModal } from "./BookingModals";
import {
  CHAPTERS,
  HOTEL_VILLA_CONFIG,
  PICTURES,
  RING_COUNT,
  getChapterForPicture,
  getPictureUrl,
  wrapIndex,
  type AerisChapter,
} from "./aerisData";
import styles from "./demo-hotel-villa.module.css";

const INITIAL_T = 4.1;
const DRIFT_SPEED = 0.085;
const MAX_SPEED = 3.2;
const RULER_TICKS = Array.from({ length: 25 }, (_, i) => i * 10);

function lerpHeight(tVal: number): number {
  const k = wrapIndex(Math.floor(tVal));
  const f = tVal - Math.floor(tVal);
  const smooth = f * f * (3 - 2 * f);
  const h0 = PICTURES[k].heightM;
  const h1 = PICTURES[wrapIndex(k + 1)].heightM;
  return h0 + (h1 - h0) * smooth;
}

export default function DemoHotelVillaPage() {
  const tRef = useRef<number>(INITIAL_T);
  const speedRef = useRef<number>(DRIFT_SPEED);
  const lastDirRef = useRef<number>(1);
  const draggingRef = useRef<boolean>(false);
  const dragLastYRef = useRef<number>(0);

  const altNumRef = useRef<HTMLSpanElement | null>(null);
  const rulerDotRef = useRef<HTMLSpanElement | null>(null);
  const viewportRef = useRef<HTMLElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const [loadProgress, setLoadProgress] = useState({ loaded: 0, total: RING_COUNT });
  const [loaderDone, setLoaderDone] = useState(false);
  const [hudVisible, setHudVisible] = useState(false);
  const [fatalError, setFatalError] = useState<string | null>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [dominantPicIdx, setDominantPicIdx] = useState<number>(
    wrapIndex(Math.floor(INITIAL_T))
  );

  const [displayedChapter, setDisplayedChapter] = useState<AerisChapter>(
    () => getChapterForPicture(Math.floor(INITIAL_T))
  );
  const [chapterRowOut, setChapterRowOut] = useState(false);
  const [linePhase, setLinePhase] = useState<"idle" | "out" | "prep">("idle");
  const targetChapterRef = useRef<AerisChapter>(displayedChapter);
  const chapterAnimatingRef = useRef(false);

  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  const pausedRef = useRef(paused);
  const reducedMotionRef = useRef(reducedMotion);
  const activeModalRef = useRef(activeModal);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    activeModalRef.current = activeModal;
  }, [activeModal]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) speedRef.current = 0;
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const handleLoadProgress = useCallback((loaded: number, total: number) => {
    setLoadProgress({ loaded, total });
  }, []);

  const handleInitialReady = useCallback(() => {
    setLoaderDone(true);
    window.setTimeout(() => {
      setHudVisible(true);
    }, 180);
  }, []);

  const handleFatalError = useCallback((msg: string) => {
    setFatalError(msg);
    setLoaderDone(true);
    setHudVisible(true);
  }, []);

  // Coordinate animated chapter headline transition without interrupting continuous dive
  useEffect(() => {
    const nextChap = getChapterForPicture(dominantPicIdx);
    targetChapterRef.current = nextChap;

    if (
      reducedMotionRef.current ||
      nextChap.id === displayedChapter.id ||
      chapterAnimatingRef.current
    ) {
      return;
    }

    chapterAnimatingRef.current = true;
    const startTimer = window.setTimeout(() => {
      setChapterRowOut(true);
      setLinePhase("out");
    }, 0);

    const swapTimer = window.setTimeout(() => {
      const latest = targetChapterRef.current;
      setDisplayedChapter(latest);
      setLinePhase("prep");
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setLinePhase("idle");
          setChapterRowOut(false);
          const latestCheck = targetChapterRef.current;
          window.setTimeout(() => {
            chapterAnimatingRef.current = false;
            if (targetChapterRef.current.id !== latestCheck.id) {
              setDominantPicIdx((prev) => wrapIndex(prev));
            }
          }, 820);
        });
      });
    }, 820);

    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(swapTimer);
    };
  }, [dominantPicIdx, displayedChapter.id]);

  const nextPicIdx = wrapIndex(dominantPicIdx + 1);
  const visibleChapter = reducedMotion
    ? getChapterForPicture(dominantPicIdx)
    : displayedChapter;

  // Continuous physics & altitude readout loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let lastRoundedHeight = Math.round(lerpHeight(tRef.current));
    let lastDomIdx = wrapIndex(Math.floor(tRef.current));

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      const isDriftDisabled =
        pausedRef.current || reducedMotionRef.current || !loaderDone;
      const targetDrift = isDriftDisabled
        ? 0
        : lastDirRef.current * DRIFT_SPEED;

      let v = speedRef.current;
      const rate = Math.abs(v) > Math.abs(targetDrift) ? 1.6 : 0.8;
      v = targetDrift + (v - targetDrift) * Math.exp(-rate * dt);
      v = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, v));
      if (isDriftDisabled && Math.abs(v) < 0.0005) v = 0;
      speedRef.current = v;

      let nextT = tRef.current + v * dt;
      nextT = ((nextT % RING_COUNT) + RING_COUNT) % RING_COUNT;
      tRef.current = nextT;

      const k = wrapIndex(Math.floor(nextT));
      const f = nextT - Math.floor(nextT);
      const domIdx = f >= 0.58 ? wrapIndex(k + 1) : k;
      if (domIdx !== lastDomIdx) {
        lastDomIdx = domIdx;
        setDominantPicIdx(domIdx);
      }

      const h = lerpHeight(nextT);
      const rounded = Math.round(h);
      if (rounded !== lastRoundedHeight) {
        lastRoundedHeight = rounded;
        if (altNumRef.current) {
          altNumRef.current.textContent = String(rounded);
        }
      }
      if (rulerDotRef.current) {
        const clampedPct = (Math.max(0, Math.min(240, h)) / 240) * 100;
        rulerDotRef.current.style.top = `${100 - clampedPct}%`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [loaderDone]);

  // Input listeners: wheel, drag, keyboard
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const pushSpeed = (delta: number) => {
      if (delta === 0) return;
      speedRef.current = Math.max(
        -MAX_SPEED,
        Math.min(MAX_SPEED, speedRef.current + delta)
      );
      lastDirRef.current = delta > 0 ? 1 : -1;
      setHasInteracted(true);
    };

    const handleWheel = (e: WheelEvent) => {
      if (activeModalRef.current) return;
      e.preventDefault();
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      else if (e.deltaMode === 2) dy *= window.innerHeight;
      const clamped = Math.max(-240, Math.min(240, dy));
      pushSpeed(clamped * 0.0022);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (activeModalRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a, input, select, textarea, [role='dialog']")) {
        return;
      }
      draggingRef.current = true;
      dragLastYRef.current = e.clientY;
      setIsDragging(true);
      setHasInteracted(true);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!draggingRef.current || activeModalRef.current) return;
      const dy = dragLastYRef.current - e.clientY;
      dragLastYRef.current = e.clientY;
      if (Math.abs(dy) >= 0.5) {
        pushSpeed(dy * 0.008);
      }
    };

    const stopDrag = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      setIsDragging(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeModalRef.current) return;
      const target = e.target as HTMLElement | null;
      if (
        e.code === "Space" &&
        target?.closest("button, a, input, select, textarea")
      ) {
        return;
      }
      if (e.code === "ArrowDown" || e.code === "PageDown") {
        e.preventDefault();
        pushSpeed(0.9);
      } else if (e.code === "ArrowUp" || e.code === "PageUp") {
        e.preventDefault();
        pushSpeed(-0.9);
      } else if (e.code === "Space") {
        e.preventDefault();
        setPaused((prev) => !prev);
        setHasInteracted(true);
      }
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    el.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", stopDrag);
    window.addEventListener("pointercancel", stopDrag);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      el.removeEventListener("wheel", handleWheel);
      el.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", stopDrag);
      window.removeEventListener("pointercancel", stopDrag);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const openModal = (modal: Exclude<ActiveModal, null>, triggerEl?: HTMLElement | null) => {
    openerRef.current = triggerEl ?? (document.activeElement as HTMLElement | null);
    setActiveModal(modal);
  };

  const closeModal = useCallback(() => {
    setActiveModal(null);
    const prev = openerRef.current;
    if (prev && typeof prev.focus === "function") {
      window.setTimeout(() => prev.focus(), 0);
    }
  }, []);

  const handleNextCardClick = () => {
    speedRef.current = Math.max(
      -MAX_SPEED,
      Math.min(MAX_SPEED, speedRef.current + 1.5)
    );
    lastDirRef.current = 1;
    setHasInteracted(true);
  };

  const handleJumpToIndex = useCallback((idx: number) => {
    const wrapped = wrapIndex(idx);
    tRef.current = wrapped + 0.1;
    speedRef.current = lastDirRef.current * DRIFT_SPEED;
    setDominantPicIdx(wrapped);
    const chap = getChapterForPicture(wrapped);
    targetChapterRef.current = chap;
    setDisplayedChapter(chap);
    setHasInteracted(true);
  }, []);

  const nextPic = PICTURES[nextPicIdx];
  const initialAlt = Math.round(lerpHeight(INITIAL_T));
  const loaderRatio = loadProgress.total
    ? Math.min(1, loadProgress.loaded / loadProgress.total)
    : 0;

  return (
    <main
      ref={viewportRef}
      className={`${styles.viewport} ${hudVisible ? styles.hudVisible : ""} ${
        isDragging ? styles.viewportDragging : ""
      }`}
    >
      <AerisCanvas
        tRef={tRef}
        speedRef={speedRef}
        reducedMotion={reducedMotion}
        onLoadProgress={handleLoadProgress}
        onInitialReady={handleInitialReady}
        onFatalError={handleFatalError}
      />

      <div className={styles.scrimTop} aria-hidden="true" />
      <div className={styles.scrimBottom} aria-hidden="true" />

      {fatalError && (
        <div role="alert" className={styles.errorBanner}>
          {fatalError} Use the Residences directory to browse all 33 scenes.
        </div>
      )}

      {/* Top Navigation & Wordmark */}
      <header className={styles.header}>
        <nav className={styles.navGroupLeft} aria-label="Direct booking links">
          <button
            type="button"
            className={styles.navLink}
            onClick={(e) => openModal("booking", e.currentTarget)}
          >
            Find Your Sky
          </button>
          <button
            type="button"
            className={styles.navLink}
            onClick={(e) => openModal("contact", e.currentTarget)}
          >
            Get in Touch
          </button>
        </nav>

        <button
          type="button"
          className={styles.wordmark}
          onClick={(e) => openModal("booking", e.currentTarget)}
          aria-label="AERIS Sky Homes: open direct WhatsApp booking"
        >
          <span className={styles.wordmarkMain}>{HOTEL_VILLA_CONFIG.brand}</span>
          <span className={styles.wordmarkSub}>{HOTEL_VILLA_CONFIG.subBrand}</span>
        </button>

        <nav className={styles.navGroupRight} aria-label="Residences and portfolio">
          <button
            type="button"
            className={styles.navLink}
            onClick={(e) => openModal("residences", e.currentTarget)}
          >
            Global Residences
          </button>
          <Link href="/#work" className={styles.navLink}>
            View Projects
          </Link>
        </nav>

        <button
          type="button"
          className={styles.mobileMenuBtn}
          onClick={(e) => openModal("booking", e.currentTarget)}
          aria-label="Book direct via WhatsApp"
        >
          Book
        </button>
      </header>

      {/* Bottom Left Chapter + Headline */}
      <section className={styles.chapterBlock} aria-label="Residence chapter">
        <div
          className={`${styles.chapterRow} ${
            chapterRowOut ? styles.chapterRowOut : ""
          }`}
        >
          <span className={styles.chapterHairline} aria-hidden="true" />
          <span className={styles.chapterLabel}>{visibleChapter.label}</span>
        </div>

        <h1 className={styles.headline}>
          <span
            className={`${styles.lineMask} ${
              linePhase === "out"
                ? styles.linePhaseOut
                : linePhase === "prep"
                ? styles.linePhasePrepareIn
                : ""
            }`}
          >
            <span className={styles.lineText}>{visibleChapter.lines[0]}</span>
          </span>
          <span
            className={`${styles.lineMask} ${styles.lineMaskSecond} ${
              linePhase === "out"
                ? styles.linePhaseOut
                : linePhase === "prep"
                ? styles.linePhasePrepareIn
                : ""
            }`}
          >
            <span className={styles.lineText}>{visibleChapter.lines[1]}</span>
          </span>
        </h1>
      </section>

      {/* Bottom Right Two White Cards */}
      <div className={styles.cardsDock}>
        <button
          type="button"
          onClick={handleNextCardClick}
          className={`${styles.whiteCard} ${styles.nextCard}`}
          aria-label={`Next viewpoint: ${nextPic.title}. Click to dive forward.`}
        >
          <div className={styles.nextCardThumbWrap}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getPictureUrl(nextPicIdx, 512)}
              alt={nextPic.title}
              width={96}
              height={74}
              fetchPriority="high"
              className={styles.nextCardThumb}
            />
          </div>
          <div key={nextPicIdx} className={styles.nextCardContent}>
            <span className={styles.nextTag}>NEXT</span>
            <span className={styles.nextTitle}>{nextPic.title}</span>
            <span className={styles.nextLine}>{nextPic.cardLine}</span>
          </div>
          <span className={styles.cardArrowCircle} aria-hidden="true">
            &#8594;
          </span>
        </button>

        <button
          type="button"
          onClick={(e) => openModal("booking", e.currentTarget)}
          className={`${styles.whiteCard} ${styles.altCard}`}
          aria-label="Current altitude above sea level. Click to book directly on WhatsApp."
        >
          <span className={styles.altRow}>
            <span ref={altNumRef} className={styles.altNumber}>
              {initialAlt}
            </span>
            <span className={styles.altUnit}>m</span>
          </span>
          <span className={styles.altCaption}>above sea level</span>
        </button>
      </div>

      {/* Right Edge Height Ruler + Pause Motion Control */}
      <aside className={styles.rulerWrap} aria-label="Elevation indicator and motion control">
        <div className={styles.rulerTrack} aria-hidden="true">
          <div className={styles.rulerLine} />
          {RULER_TICKS.map((meters) => {
            const topPct = 100 - (meters / 240) * 100;
            const isMajor = meters % 60 === 0;
            return (
              <div key={meters}>
                <span
                  className={`${styles.rulerTick} ${
                    isMajor ? styles.rulerTickMajor : ""
                  }`}
                  style={{ top: `${topPct}%` }}
                />
                {isMajor && (
                  <span
                    className={styles.rulerLabel}
                    style={{ top: `${topPct}%` }}
                  >
                    {meters} m
                  </span>
                )}
              </div>
            );
          })}
          <span
            ref={rulerDotRef}
            className={styles.rulerDot}
            style={{ top: `${100 - (initialAlt / 240) * 100}%` }}
          />
        </div>

        <button
          type="button"
          className={styles.pauseToggleBtn}
          aria-pressed={paused}
          aria-label={paused ? "Resume automatic dive" : "Pause automatic dive"}
          onClick={() => setPaused((prev) => !prev)}
        >
          {paused ? "Play" : "Pause"}
        </button>
      </aside>

      {/* Bottom Center Scroll Hint */}
      <div
        className={`${styles.scrollHint} ${
          hasInteracted ? styles.scrollHintHidden : ""
        }`}
        aria-hidden="true"
      >
        <div className={styles.mouseOutline}>
          <span className={styles.mouseWheelDot} />
        </div>
        <span className={styles.scrollText}>SCROLL TO DIVE IN</span>
      </div>

      {/* Fullscreen Loader */}
      <div
        className={`${styles.loader} ${loaderDone ? styles.loaderDone : ""}`}
        role="status"
        aria-live="polite"
        aria-hidden={loaderDone}
      >
        <span className={styles.loaderBrand}>{HOTEL_VILLA_CONFIG.brand}</span>
        <div className={styles.loaderTrack}>
          <div
            className={styles.loaderFill}
            style={{ transform: `scaleX(${loaderRatio})` }}
          />
        </div>
        <span className={styles.loaderStatus}>
          {loadProgress.loaded}/{loadProgress.total}
        </span>
      </div>

      {activeModal && (
        <BookingModals
          activeModal={activeModal}
          currentChapter={
            CHAPTERS.find((c) => c.id === visibleChapter.id) ?? CHAPTERS[0]
          }
          currentPicIndex={dominantPicIdx}
          paused={paused}
          onTogglePause={() => setPaused((prev) => !prev)}
          onJumpToIndex={handleJumpToIndex}
          onSwitchModal={(m) => setActiveModal(m)}
          onClose={closeModal}
        />
      )}
    </main>
  );
}
