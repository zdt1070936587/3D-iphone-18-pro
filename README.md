# iPhone 18 Pro · 交互式 3D 分层拆解

一个离线单页：把 iPhone 18 Pro 从整机一步步"拆开"——屏幕、电池、主板、相机模组、MagSafe、背板逐层滑出，随时查看每一层的厚度预算、规格与物理位置；镜头盖上（透过幽灵化的背板）特写主摄的**六叶可变光圈**，四档 ƒ 值实时收缩并换算 EV 与进光面积。

> 建模说明：基础款 iPhone 18 尚未发布、规格仅为传闻，因此本作按 **iPhone 18 Pro** 建模。尺寸、重量、屏幕、芯片取自 Apple 官方规格页（support.apple.com/en-us/148590），内部结构与可变光圈取自 iFixit 2026 拆解报告。

![整机](screenshots/01-hero-assembled.png)

## 目录结构

```
3D-iphone-18-pro/
├─ iphone-18-pro.html     最终产物：单文件离线页面（≈800 KB），双击即可打开
├─ README.md
├─ src/                   源码（ES Modules，见下文）
├─ screenshots/           精选截图（8 张）
├─ review/                审查用全状态截图（13 个状态）+ 联系表 sheet-a/b/c.png
└─ tools/review.mjs       审查截图脚本（Playwright）
```

## 技术栈

| 层 | 技术 |
|---|---|
| 渲染 | three.js **r186**（ES Modules，构建时打包内联） |
| 材质 | `MeshPhysicalMaterial`（陶瓷盾玻璃 clearcoat、阳极铝、铜线圈、镜片玻璃等） |
| 后处理 | `EffectComposer` + `GTAOPass`（环境光遮蔽，半径 1.6 mm，避开地面）+ `OutputPass`（Neutral 色调映射、sRGB 输出） |
| 光照 | 方向光 VSM 软阴影（4096 贴图，按纹素对齐防抖动）+ 半球光 + 冷色补光 + PMREM 环境图 |
| 自定义着色器 | 虹膜叶片（六边形光圈，按扇区着色并勾出叶片叠缝）、地面网格淡出；屏幕用自发光贴图（`emissiveMap`） |
| 单位 | 全部为毫米，相机/几何/阴影参数同量纲 |
| UI | 纯 DOM/SVG 覆盖层（1600×900 等比缩放居中），无前端框架 |
| 构建/审查 | Node.js esbuild 打包；Playwright 无头 Chromium 截图审查 |

## 代码结构（`src/`）

| 文件 | 职责 |
|---|---|
| `kin.js` | **规格与运动学（纯函数）**：整机尺寸 `D`、厚度预算 `STACK`、各部件的爆炸方向/行程/时间窗口 `PARTS`、步骤 `STEPS`、规格文案 `SPEC`。`poseAt(s, N)` 由单一输入 **s（0 整机 → 1 全展开）** 与光圈 ƒ 值 `N` 推出每个部件的 z、当前活动件、展开跨度；`aperture(N)` 推出六边形光圈内切半径、EV、进光面积（面积 ∝ 1/N²）。 |
| `phone.js` | **几何**：`buildPhone()` 用毫米级几何搭出 7 个部件（背板+相机凸台+Logo、MagSafe 铜线圈与磁环、电池、相机模组+虹膜着色器、Taptic/扬声器、双层主板与芯片、显示屏总成）。`update(pose, {xray, hideBack})` 应用位姿并做 X 光/幽灵化（透明翻转时重编译着色器）。`anchors(pose)` 给出标签与相机取景用的锚点。 |
| `stage.js` | **舞台**：渲染器、场景、相机、灯光、阴影、地面、GTAO 与输出通道；`frame(st, cam)` 为每帧入口，`project()` 把毫米坐标投到屏幕像素，`setQuality()` 切换三档画质（MSAA 8/4/2、AO 开关、阴影 4096/2048/1024）。 |
| `console.js` | **控制台覆盖层**：标题、STACK 厚度预算条、SUBSYSTEM 规格卡、STEP/VIEWS/DISPLAY/IRIS 按钮、EXPLODE 时间轴、带引线的标注。`createConsole(app).update(s)` 由状态一次性刷新。 |
| `live.js` | **主循环**：输入（按钮、滑块、拖拽、键盘）、32 秒自动巡览脚本 `SCRIPT`（带虚拟光标与点击涟漪）、相机视角函数 `VIEW_FN`、标签排布 `makeLabels`、三档画质自适应。`window.LIVE.freeze()` 供审查脚本定位到任意状态。 |
| `main.js` | 入口：创建舞台、启动主循环。 |

数据流：`输入 → s, N, view, 开关 → poseAt → phone.update + stage.frame → console.update`。所有读数（跨度、厚度条、EV、规格）都从同一个 `pose` 派生，没有一个数字是手写的。

## 页面操作

打开后自动播放 32 秒巡览（带虚拟光标演示）；任何点击、拖拽、按键都会接管控制，左上角巡游芯片可随时重新启动巡览。

### 鼠标

| 操作 | 作用 |
|---|---|
| 在 3D 区域**拖拽** | 绕机身旋转（方位 / 俯仰） |
| 底部 **EXPLODE** 时间轴 | 拖动或点击，直接跳到对应的 s |
| `STEP` 按钮 | 整机 / 屏幕 / 电池 / 主板 / 相机 / 全展开 |
| `VIEWS` 按钮 | HERO（默认 3/4 视角）/ FRONT / BACK / SIDE / PLAN / CAMERA（镜头特写） |
| `DISPLAY` 按钮 | LABELS（标注）/ X-RAY（X 光）/ ORBIT（自动环绕） |
| `IRIS` 按钮 | ƒ/1.48 · ƒ/1.8 · ƒ/2.8 · ƒ/4 四档光圈 |
| `▶ / ❚❚` | 巡览播放 / 暂停 |

### 键盘

| 按键 | 作用 |
|---|---|
| `1` – `6` | 视角：HERO / FRONT / BACK / SIDE / PLAN / CAMERA |
| `[` / `]` | 上一步 / 下一步 |
| `空格` | 播放 / 暂停 |
| `X` | X-RAY 开关 |
| `L` | 标注开关 |
| `O` | 自动环绕开关 |
| `A` | 切换到下一档光圈 |

### 读数说明

- **STACK 厚度预算条**：各层厚度恒加到 8.75 mm，当前取出的层点亮。
- **SUBSYSTEM**：当前部件的中英文名、规格两行、"已滑出 x / 行程 mm · 时间窗口"。
- **EXPLODE**：`展开跨度 10.6 → 100.5 mm`，时间轴刻度为各部件的起始窗口。
- **IRIS**（相机视角）：ƒ 值、EV 变化、进光面积百分比、内切半径。

## 截图

| 全展开（s = 1） | 相机特写 · ƒ/1.48 |
|---|---|
| ![](screenshots/02-hero-full-exploded.png) | ![](screenshots/03-camera-f148.png) |

| 相机特写 · ƒ/4（六边形光圈收缩） | X-RAY · 主板取出中 |
|---|---|
| ![](screenshots/04-camera-f4.png) | ![](screenshots/05-xray-board.png) |

| 背面（陶瓷盾 + 相机凸台） | 侧面 · 全展开 |
|---|---|
| ![](screenshots/06-back-assembled.png) | ![](screenshots/07-side-full.png) |

俯视（s = 0.7）：

![俯视](screenshots/08-plan.png)

## 重新构建与审查

```bash
# 构建：把 src/ 打包成单文件 HTML（需 Node.js）
node ~/.codebuddy/skills/teardown/sims/build.mjs ./src

# 审查：无头浏览器截取 13 个状态，输出到 review/，并打印页面错误
node tools/review.mjs iphone-18-pro.html
```

画质自适应：触屏或小窗口自动降到第 2 档；帧率持续偏低时逐级降档（MSAA → AO → 阴影分辨率）。
