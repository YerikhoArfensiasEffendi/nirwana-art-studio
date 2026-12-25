"use client";

import { useEffect } from "react";

let hasLoggedNotice = false;

export function ConsoleNotice() {
  useEffect(() => {
    if (hasLoggedNotice) return;
    hasLoggedNotice = true;

    console.log(
      "%c WARDONESOFTWARE ",
      "background:#7A0C1B;color:#F5C542;font-weight:800;font-size:15px;padding:6px 12px;border-radius:6px;letter-spacing:0.12em;"
    );
    console.log(
      "%csystem developer by WARDONESOFTWARE, do not touch and put script here",
      "color:#F5C542;background:#120308;font-size:13px;font-weight:700;padding:8px 12px;border-left:4px solid #D4AF37;border-radius:4px;"
    );
  }, []);

  return null;
}
