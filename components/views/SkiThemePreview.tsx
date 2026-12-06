"use client";

import { useEffect } from "react";

/** 仅预览：?theme= 覆盖页面根节点主题，不写入存储、不改变 canonical */
export default function SkiThemePreview() {
  useEffect(() => {
    const theme = new URLSearchParams(window.location.search).get("theme");
    if (!theme || !/^[a-z-]{1,20}$/.test(theme)) return;
    const root = document.querySelector(".section-page");
    if (root) root.setAttribute("data-ski-theme", theme);
  }, []);
  return null;
}
