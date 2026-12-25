"use client";

import { useEffect } from "react";
import { SITE_CONFIG } from "@/config/site";

let hasLoggedNotice = false;

export function ConsoleNotice() {
  useEffect(() => {
    if (hasLoggedNotice) return;
    hasLoggedNotice = true;

    const brandBadge =
      "background:linear-gradient(90deg,#6E0A18 0%,#960E23 100%);color:#F5C542;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-weight:800;font-size:13px;padding:6px 14px;border-radius:4px 0 0 4px;letter-spacing:0.16em;";
    const envBadge =
      "background:#0B3B66;color:#FFFFFF;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-weight:600;font-size:13px;padding:6px 12px;border-radius:0 4px 4px 0;letter-spacing:0.08em;";
    const stopStyle =
      "color:#DC2626;font-family:system-ui,-apple-system,sans-serif;font-weight:900;font-size:30px;line-height:1.25;";
    const headlineStyle =
      "color:#FFFFFF;background:#120308;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12.5px;font-weight:700;padding:10px 14px;border-left:4px solid #F5C542;border-radius:4px;line-height:1.6;";
    const bodyStyle =
      "font-family:system-ui,-apple-system,sans-serif;font-size:12.5px;line-height:1.65;";
    const metaKeyStyle =
      "font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:11.5px;font-weight:600;opacity:0.75;";
    const metaValStyle =
      "color:#D97706;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:11.5px;font-weight:700;";

    console.log("%cWARDONESOFTWARE%cPRODUCTION SYSTEM", brandBadge, envBadge);
    console.log("%cSTOP!", stopStyle);
    console.log(
      "%cSystem developer by WARDONESOFTWARE — Do not touch or paste any script here.",
      headlineStyle
    );
    console.log(
      "%cThis browser console is intended strictly for authorized system engineers.\n" +
        "Pasting or running untrusted code here can expose session credentials or compromise system security (Self-XSS).",
      bodyStyle
    );
    console.log(
      "%cPlatform : %c" +
        SITE_CONFIG.name +
        "\n%cTeam     : %c" +
        SITE_CONFIG.developerCredit.members +
        " (" +
        SITE_CONFIG.developerCredit.studio +
        ")",
      metaKeyStyle,
      metaValStyle,
      metaKeyStyle,
      metaValStyle
    );
  }, []);

  return null;
}
