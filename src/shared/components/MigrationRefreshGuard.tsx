"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { APP_RELEASE_ID, MIGRATION_NOTICE } from "@/config/release";

const ACK_STORAGE_KEY = "nasw_db_migration_ack_v1";
const RELOAD_COUNTDOWN_SECONDS = 4;
const VERSION_CHECK_COOLDOWN_MS = 180_000;

function readAckSafe(): string | null {
  try {
    return (
      window.localStorage.getItem(ACK_STORAGE_KEY) ??
      window.sessionStorage.getItem(ACK_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

function persistAckSafe(value: string): boolean {
  let persisted = false;
  try {
    window.localStorage.setItem(ACK_STORAGE_KEY, value);
    if (window.localStorage.getItem(ACK_STORAGE_KEY) === value) {
      persisted = true;
    }
  } catch {
    // Fallback to sessionStorage below
  }
  try {
    window.sessionStorage.setItem(ACK_STORAGE_KEY, value);
    if (window.sessionStorage.getItem(ACK_STORAGE_KEY) === value) {
      persisted = true;
    }
  } catch {
    // Ignore restricted storage
  }
  return persisted;
}

export function MigrationRefreshGuard() {
  const [visible, setVisible] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RELOAD_COUNTDOWN_SECONDS);
  const triggeredRef = useRef(false);
  const lastCheckRef = useRef<number>(Date.now());

  const triggerReloadNow = useCallback(() => {
    persistAckSafe(APP_RELEASE_ID);
    window.location.reload();
  }, []);

  const showNoticeAndScheduleReload = useCallback((targetReleaseId: string) => {
    if (triggeredRef.current) return;
    // Only auto-reload if we can persist the ack (guarantees zero reload loops on restricted browsers)
    if (!persistAckSafe(targetReleaseId)) return;
    triggeredRef.current = true;
    setSecondsLeft(RELOAD_COUNTDOWN_SECONDS);
    setVisible(true);
  }, []);

  // 1. One-time notice & forced single reload for every browser opening this migration release
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (/bot|crawl|spider|lighthouse/i.test(navigator.userAgent)) return;

    const acked = readAckSafe();
    if (acked !== APP_RELEASE_ID) {
      showNoticeAndScheduleReload(APP_RELEASE_ID);
    }
  }, [showNoticeAndScheduleReload]);

  // 2. Countdown timer -> automatic hard refresh once countdown reaches 0
  useEffect(() => {
    if (!visible) return;
    if (secondsLeft <= 0) {
      window.location.reload();
      return;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [visible, secondsLeft]);

  // 3. Detect future backend migrations on tabs left open (0 DB queries via /api/health)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkServerRelease = async () => {
      if (triggeredRef.current) return;
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastCheckRef.current < VERSION_CHECK_COOLDOWN_MS) return;
      lastCheckRef.current = now;

      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { releaseId?: string };
        if (data.releaseId && data.releaseId !== APP_RELEASE_ID) {
          showNoticeAndScheduleReload(data.releaseId);
        }
      } catch {
        // Ignore transient offline errors
      }
    };

    const intervalId = window.setInterval(checkServerRelease, VERSION_CHECK_COOLDOWN_MS);
    document.addEventListener("visibilitychange", checkServerRelease);
    window.addEventListener("focus", checkServerRelease);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", checkServerRelease);
      window.removeEventListener("focus", checkServerRelease);
    };
  }, [showNoticeAndScheduleReload]);

  if (!visible) return null;

  const progressPercent = Math.max(
    0,
    Math.min(
      100,
      ((RELOAD_COUNTDOWN_SECONDS - secondsLeft) / RELOAD_COUNTDOWN_SECONDS) * 100
    )
  );

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="nasw-migration-title"
      aria-describedby="nasw-migration-desc"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#120308]/80 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#D4AF37]/40 bg-[#1B060E] text-white shadow-2xl overflow-hidden">
        <div className="px-6 pt-6 pb-5 space-y-3.5">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#7A0C1B]/90 border border-[#F5C542]/35 px-3 py-1">
            <span className="h-2 w-2 rounded-full bg-[#F5C542] animate-pulse" />
            <span className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#F5C542]">
              {MIGRATION_NOTICE.badge}
            </span>
          </div>

          <h2
            id="nasw-migration-title"
            className="text-lg sm:text-xl font-extrabold tracking-tight text-white"
          >
            {MIGRATION_NOTICE.title}
          </h2>

          <p
            id="nasw-migration-desc"
            className="text-sm leading-relaxed text-rose-100/85"
          >
            {MIGRATION_NOTICE.message}
          </p>

          <div className="pt-1 space-y-2">
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#D4AF37] to-[#F5C542] transition-all duration-700 ease-linear"
                style={{ width: `${Math.max(12, progressPercent)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-rose-100/75">
              <span>Memuat ulang otomatis dalam {secondsLeft} detik...</span>
              <span className="font-mono text-[11px] text-[#F5C542]">PostgreSQL Live</span>
            </div>
          </div>
        </div>

        <div className="px-6 py-3.5 bg-black/25 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={triggerReloadNow}
            className="inline-flex items-center justify-center rounded-xl bg-[#D4AF37] hover:bg-[#F5C542] text-slate-950 font-bold text-xs sm:text-sm px-4 py-2.5 min-h-[40px] transition-colors cursor-pointer"
          >
            Muat Ulang Sekarang
          </button>
        </div>
      </div>
    </div>
  );
}
