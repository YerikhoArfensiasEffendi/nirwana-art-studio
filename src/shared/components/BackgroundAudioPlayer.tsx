"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const AUDIO_SRC = "/audio/nirwana-ambient.mp3";
const PREF_STORAGE_KEY = "nasw_ambient_audio_pref";
const TARGET_VOLUME = 0.42;
const FADE_IN_MS = 1800;
const FADE_OUT_MS = 1100;

type AudioState = "playing" | "fading-out" | "muted" | "awaiting-gesture";

export function BackgroundAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const fadeRafRef = useRef<number>(0);
  const fadeDoneTimerRef = useRef<number>(0);
  const mountedRef = useRef<boolean>(true);
  const stateRef = useRef<AudioState>("awaiting-gesture");
  const userExplicitlyMutedRef = useRef<boolean>(false);

  const [audioState, setAudioState] = useState<AudioState>("awaiting-gesture");

  const setSyncedState = useCallback((next: AudioState) => {
    stateRef.current = next;
    if (mountedRef.current) {
      setAudioState(next);
    }
  }, []);

  const cancelFade = useCallback(() => {
    if (fadeRafRef.current) {
      window.cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = 0;
    }
    if (fadeDoneTimerRef.current) {
      window.clearTimeout(fadeDoneTimerRef.current);
      fadeDoneTimerRef.current = 0;
    }
  }, []);

  // Lazily attach Web Audio GainNode after playback starts (zero console warnings, smooth on iOS & desktop)
  const ensureAudioGraph = useCallback((): {
    ctx: AudioContext;
    gain: GainNode;
  } | null => {
    const audio = audioRef.current;
    if (!audio || typeof window === "undefined") return null;

    if (audioCtxRef.current && gainNodeRef.current) {
      return { ctx: audioCtxRef.current, gain: gainNodeRef.current };
    }

    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioCtxCtor) return null;

    try {
      const ctx = new AudioCtxCtor();
      const source = ctx.createMediaElementSource(audio);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      source.connect(gain);
      gain.connect(ctx.destination);
      audio.volume = 1;
      audioCtxRef.current = ctx;
      gainNodeRef.current = gain;
      return { ctx, gain };
    } catch {
      return null;
    }
  }, []);

  const rampVolume = useCallback(
    (targetVolume: number, durationMs: number, onDone?: () => void) => {
      const audio = audioRef.current;
      if (!audio) return;

      cancelFade();

      const graph = audioCtxRef.current && gainNodeRef.current
        ? { ctx: audioCtxRef.current, gain: gainNodeRef.current }
        : null;

      if (graph) {
        const now = graph.ctx.currentTime;
        const durationSec = Math.max(0.05, durationMs / 1000);
        const currentGain = graph.gain.gain.value;
        graph.gain.gain.cancelScheduledValues(now);
        graph.gain.gain.setValueAtTime(currentGain, now);
        graph.gain.gain.linearRampToValueAtTime(
          Math.min(1, Math.max(0, targetVolume)),
          now + durationSec
        );
        if (onDone) {
          fadeDoneTimerRef.current = window.setTimeout(() => {
            fadeDoneTimerRef.current = 0;
            onDone();
          }, durationMs + 30);
        }
        return;
      }

      // Fallback smooth cosine ramp directly on HTMLAudioElement.volume
      const startVolume = Number.isFinite(audio.volume) ? audio.volume : 0;
      const delta = targetVolume - startVolume;
      if (Math.abs(delta) < 0.002 || durationMs <= 0) {
        audio.volume = Math.min(1, Math.max(0, targetVolume));
        onDone?.();
        return;
      }

      const startTime = performance.now();

      const step = (now: number) => {
        if (!mountedRef.current) return;
        const progress = Math.min(1, (now - startTime) / durationMs);
        const eased = 0.5 - 0.5 * Math.cos(Math.PI * progress);
        const nextVol = startVolume + delta * eased;
        audio.volume = Math.min(1, Math.max(0, nextVol));

        if (progress < 1) {
          fadeRafRef.current = window.requestAnimationFrame(step);
        } else {
          fadeRafRef.current = 0;
          audio.volume = Math.min(1, Math.max(0, targetVolume));
          onDone?.();
        }
      };

      fadeRafRef.current = window.requestAnimationFrame(step);
    },
    [cancelFade]
  );

  const startWithSmoothFadeIn = useCallback(
    async (durationMs: number = FADE_IN_MS): Promise<boolean> => {
      const audio = audioRef.current;
      if (!audio) return false;

      cancelFade();
      audio.muted = false;

      const existingGraph =
        audioCtxRef.current && gainNodeRef.current
          ? { ctx: audioCtxRef.current, gain: gainNodeRef.current }
          : null;

      if (existingGraph && existingGraph.ctx.state === "suspended") {
        try {
          await existingGraph.ctx.resume();
        } catch {
          // Will be handled by audio.play() catch below
        }
      } else if (!existingGraph && audio.paused) {
        audio.volume = 0;
      }

      try {
        await audio.play();
        if (!mountedRef.current) return false;

        const graph = ensureAudioGraph();
        if (graph && graph.ctx.state === "suspended") {
          await graph.ctx.resume();
        }

        setSyncedState("playing");
        rampVolume(TARGET_VOLUME, durationMs);
        return true;
      } catch {
        if (!mountedRef.current) return false;
        if (!userExplicitlyMutedRef.current) {
          setSyncedState("awaiting-gesture");
        }
        return false;
      }
    },
    [cancelFade, ensureAudioGraph, rampVolume, setSyncedState]
  );

  const stopWithSmoothFadeOut = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const currentLevel = gainNodeRef.current
      ? gainNodeRef.current.gain.value
      : audio.volume;

    if (audio.paused || currentLevel <= 0.005) {
      cancelFade();
      if (gainNodeRef.current && audioCtxRef.current) {
        gainNodeRef.current.gain.setValueAtTime(0, audioCtxRef.current.currentTime);
      } else {
        audio.volume = 0;
      }
      audio.pause();
      setSyncedState("muted");
      return;
    }

    setSyncedState("fading-out");
    rampVolume(0, FADE_OUT_MS, () => {
      if (!mountedRef.current) return;
      if (stateRef.current === "fading-out") {
        audio.pause();
        setSyncedState("muted");
      }
    });
  }, [cancelFade, rampVolume, setSyncedState]);

  // Initial autoplay attempt + seamless fallback on first user interaction
  useEffect(() => {
    mountedRef.current = true;

    try {
      const savedPref = window.sessionStorage.getItem(PREF_STORAGE_KEY);
      if (savedPref === "muted") {
        userExplicitlyMutedRef.current = true;
        setSyncedState("muted");
        return () => {
          mountedRef.current = false;
          cancelFade();
        };
      }
    } catch {
      // Ignore storage errors
    }

    let gestureBound = false;

    const removeGestureListeners = () => {
      if (!gestureBound) return;
      gestureBound = false;
      window.removeEventListener("pointerdown", handleFirstGesture, true);
      window.removeEventListener("keydown", handleFirstGesture, true);
      window.removeEventListener("touchstart", handleFirstGesture, true);
    };

    const handleFirstGesture = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-audio-toggle='true']")) {
        removeGestureListeners();
        return;
      }

      removeGestureListeners();
      if (userExplicitlyMutedRef.current) return;
      if (stateRef.current === "playing") return;

      void startWithSmoothFadeIn(FADE_IN_MS);
    };

    const bindGestureFallback = () => {
      if (gestureBound || userExplicitlyMutedRef.current) return;
      gestureBound = true;
      window.addEventListener("pointerdown", handleFirstGesture, { capture: true, passive: true });
      window.addEventListener("keydown", handleFirstGesture, { capture: true, passive: true });
      window.addEventListener("touchstart", handleFirstGesture, { capture: true, passive: true });
    };

    let startedInit = false;
    const kickOffAudio = () => {
      if (startedInit || !mountedRef.current || userExplicitlyMutedRef.current) return;
      startedInit = true;
      void startWithSmoothFadeIn(FADE_IN_MS).then((started) => {
        if (!started && mountedRef.current && !userExplicitlyMutedRef.current) {
          bindGestureFallback();
        }
      });
    };

    // Wait until splash finishes (or 1800ms cap) so the 2.1MB MP3 download & decode
    // never competes with initial page render and splash animations.
    const audioEl = audioRef.current;
    const onSplashDone = () => kickOffAudio();
    if (document.documentElement.dataset.splashActive === "true") {
      window.addEventListener("nasw:splash-done", onSplashDone, { once: true });
    }
    const initTimer = window.setTimeout(
      kickOffAudio,
      document.documentElement.dataset.splashActive === "true" ? 2200 : 450
    );

    return () => {
      mountedRef.current = false;
      window.removeEventListener("nasw:splash-done", onSplashDone);
      window.clearTimeout(initTimer);
      removeGestureListeners();
      cancelFade();
      audioEl?.pause();
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close();
      }
      audioCtxRef.current = null;
      gainNodeRef.current = null;
    };
  }, [cancelFade, setSyncedState, startWithSmoothFadeIn]);

  const handleToggle = () => {
    if (audioState === "playing") {
      userExplicitlyMutedRef.current = true;
      try {
        window.sessionStorage.setItem(PREF_STORAGE_KEY, "muted");
      } catch {
        // Ignore storage errors
      }
      stopWithSmoothFadeOut();
    } else {
      userExplicitlyMutedRef.current = false;
      try {
        window.sessionStorage.setItem(PREF_STORAGE_KEY, "on");
      } catch {
        // Ignore storage errors
      }
      void startWithSmoothFadeIn(1400);
    }
  };

  const isOn = audioState === "playing";
  const isFadingOut = audioState === "fading-out";

  return (
    <>
      <audio
        ref={audioRef}
        src={AUDIO_SRC}
        loop
        preload="none"
        playsInline
        aria-hidden="true"
      />

      {/* Minimalist Floating Sound Control — Bottom Right Corner with Safe-Area Clearance */}
      <div
        className="fixed right-3.5 sm:right-5 z-[80]"
        style={{ bottom: "max(0.875rem, env(safe-area-inset-bottom))" }}
      >
        <button
          type="button"
          data-audio-toggle="true"
          data-magnetic="5"
          onClick={handleToggle}
          aria-pressed={isOn}
          aria-label={
            isOn
              ? "Matikan musik latar Nirwana Art Studio"
              : "Nyalakan musik latar Nirwana Art Studio"
          }
          title={isOn ? "Matikan Musik Latar" : "Nyalakan Musik Latar"}
          className={`group inline-flex items-center justify-center gap-2 rounded-full min-w-[44px] min-h-[44px] px-3 sm:px-3.5 py-2 text-xs font-bold border shadow-[0_10px_28px_rgba(11,59,102,0.28)] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
            isOn
              ? "bg-[#960E23] hover:bg-[#0B3B66] border-[#F5C542]/65 text-white"
              : "bg-white/95 border-slate-300 text-slate-700 hover:border-[#960E23] hover:text-[#960E23]"
          }`}
        >
          <span className="inline-flex items-center gap-1.5" aria-hidden="true">
            {isOn ? (
              <svg
                className="w-4 h-4 text-[#F5C542] shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11 5L6 9H2v6h4l5 4V5z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14"
                />
              </svg>
            ) : (
              <svg
                className="w-4 h-4 text-slate-500 group-hover:text-[#960E23] shrink-0 transition-colors"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11 5L6 9H2v6h4l5 4V5z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M22 9l-6 6M16 9l6 6"
                />
              </svg>
            )}

            <span className="inline-flex items-end gap-[2.5px] h-3.5 w-3.5 justify-center">
              <span
                className={`w-[2.5px] rounded-full transition-colors duration-300 ${
                  isOn ? "bg-[#F5C542] audio-eq-bar-1" : "h-[4px] bg-slate-400"
                }`}
              />
              <span
                className={`w-[2.5px] rounded-full transition-colors duration-300 ${
                  isOn ? "bg-[#F5C542] audio-eq-bar-2" : "h-[7px] bg-slate-400"
                }`}
              />
              <span
                className={`w-[2.5px] rounded-full transition-colors duration-300 ${
                  isOn ? "bg-[#F5C542] audio-eq-bar-3" : "h-[4px] bg-slate-400"
                }`}
              />
            </span>
          </span>

          <span className="hidden sm:inline tracking-wide whitespace-nowrap">
            {isOn ? "Sound On" : isFadingOut ? "Muting..." : "Muted"}
          </span>
        </button>
      </div>
    </>
  );
}
