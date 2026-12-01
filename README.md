# iPhone 18 Pro / 分层拆解 — 交互式 3D 页面

- `iphone-18-pro.html` — 最终产物，单文件离线页面（约 796 KB），双击用浏览器打开即可。
- `src/` — 源码（`kin.js` 运动学 / `phone.js` 几何 / `stage.js` 舞台 / `console.js` 面板 / `live.js` 主循环 / `main.js` 入口）。
  重新构建：`node ~/.codebuddy/skills/teardown/sims/build.mjs ./src`
- `review/` — 13 个状态的审查截图与联系表 `sheet-a/b/c.png`。
- `tools/review.mjs` — 审查截图脚本：`node tools/review.mjs <html 路径>`。

说明：基础款 iPhone 18 尚未发布，本模型按 iPhone 18 Pro 建模（Apple 官方规格 + iFixit 2026 拆解）。
