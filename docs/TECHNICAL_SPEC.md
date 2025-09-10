# 技术规格说明

## 概览（目标/范围/角色/依赖/假设）

* **目标**：在纯前端环境中，为用户提供对任意图片进行尺寸调整、任意位置加字（重点支持中文不乱码）、设置丰富字效（字体/颜色/描边/阴影/渐变/动效等），并一键导出高质量 PNG/JPEG/WebP 或 PDF 的工具。
* **范围**：

  * 图片导入：PNG/JPEG/WebP/SVG（栅格化）。
  * 画布编辑：缩放/对齐/参考线/吸附、撤销重做、网格、标尺。
  * 文本：中文优先、英数与表情兼容；横排/竖排、自动换行、字距/行距、描边阴影/渐变/发光。
  * 动效：入场/强调/出场预设与预览（导出静态帧；动图/WebM 作为后续可选）。
  * 导出：PNG（透明）、JPEG（质量可调）、WebP、PDF（单页）。
* **角色**：终端用户（创作/导出）、系统（渲染/导出/持久化本地）。
* **技术栈推荐**（前端纯静态部署）：

  * 框架：**React 18 + TypeScript 5**（组件与状态可维护性最佳）。
  * 画布层：**Fabric.js 6**（MIT；对象化编辑、文本效果成熟）。
  * PDF：**pdf-lib**（字体/位图嵌入灵活）或备选 jsPDF（当仅嵌入位图）。
  * 状态管理：Zustand（轻量）、Immer（不可变辅助）。
  * 字体加载：FontFace API + 本地缓存（IndexedDB）。
  * 打包：Vite；UI 库：TailwindCSS + Radix（可选）。
* **依赖**：浏览器支持 Canvas 2D、OffscreenCanvas（可用时）、Web Worker、FontFaceSet、File System Access API（可选）。
* **假设**：

  1. 无服务端；所有数据与字体在本地浏览器处理与缓存。
  2. 导出 PDF 以**位图嵌入**为默认，保证跨平台不缺字；矢量文字导出作为后续增强。
  3. 动效**仅预览**，V1 不生成动图/视频（列入扩展）。

---

## 功能描述（模块→子模块：目的/状态/交互/边界）

### 1. 资产导入模块

* **目的**：加载用户图片到画布。
* **能力**：

  * 支持拖拽/点击上传；格式：PNG/JPEG/WebP/SVG（栅格化成位图）。
  * 校验：文件大小 ≤ **20 MB**；像素宽高 ≤ **8000×8000 px**；分辨率自动识别 EXIF 方向并矫正。
  * 失败反馈：格式不支持/文件过大/像素超限/解码失败。
* **边界**：多图片导入按图层叠加；首张图片默认适配画布。

### 2. 画布管理模块

* **目的**：配置与操作画布。
* **能力**：

  * 画布尺寸：预设（1080×1080、1920×1080、A4\@300DPI 等）与自定义（最小 **64 px**，最大 **8000 px**）。
  * 尺寸单位：px（主）、mm/in（换算显示）；DPI 设置：**72/150/300** 选项，默认 **300**。
  * 缩放与视图：1%–1600%（滚轮缩放）；画布平移；网格（间距 8/10/20 px）；标尺（px/mm）。
  * 对齐吸附：边/中心/间距；智能参考线。
  * 历史：撤销/重做（各 **100 步**上限）；自动保存（每 **5 s** 或关键操作）。
* **边界**：超大画布触发性能降级（见“风险与降级”）。

### 3. 文本编辑模块（中文优先）

* **目的**：在任意位置添加与编辑文字，保证中文不乱码。
* **能力**：

  * 文字对象：单击创建；拖拽移动/旋转/缩放；多选与对齐。
  * 文本布局：横排（默认）/竖排（vertical-rl）；自动换行；文本框固定宽度可选。
  * 字体：内置字体包（详见“数据结构与接口/枚举/字体”）；字体异步加载与可用状态指示；缺字自动回退。
  * 排版参数：字号 **4–512 px**（默认 48）、字距 **-0.1–1.0 em**、行距 **0.8–3.0**、段前/后距、对齐（左/中/右/两端）。
  * 字效：描边（宽 **0–20 px**，连接样式 round/miter）、阴影（x/y/模糊/透明度）、填充渐变（线性/径向）、外发光/内发光、背景色与圆角、文本透明度。
  * 颜色：HEX/RGB/HSL/取色器（含吸管从画布取色）。
  * 预设样式：标题/副标题/水印/强调标签。
  * 动效预览（V1 预览态）：淡入/滑入/打字机/闪烁/弹跳；时间轴预览区；导出时可选“当前帧”。
* **边界**：文本过长自动分页提示（PDF 导出仅单页，给出裁切或缩放建议）。

### 4. 导出与分享模块

* **目的**：高质量导出位图或 PDF。
* **能力**：

  * 图片导出：PNG（透明可选）、JPEG（质量 0.6–1.0，默认 0.92）、WebP（质量 0.6–1.0，默认 0.92）；导出倍率 **0.5–4×**（默认 1×）。
  * PDF 导出：页面尺寸 = 画布尺寸 / DPI 换算（mm/in 展示）；内容以位图嵌入（PNG，无损）；可选背景色。
  * 文件名模板：`{projectName}_{yyyyMMdd_HHmmss}.{ext}`。
  * 批量导出：同一工程的多倍率/多格式一键导出（最多 **3 种**）。
* **边界**：单次导出内存峰值受限（浏览器）；超限触发分片渲染或降倍率。

### 5. 资源与缓存模块

* **目的**：字体与工程缓存，离线可用。
* **能力**：

  * 字体：首次加载打包 WOFF2；使用 FontFace API 注入；IndexedDB 缓存；校验哈希；超时 **8 s** 回退。
  * 工程：本地保存为 JSON；自动保存与历史；导入/导出 `.cproj`（自定义工程格式）。

---

## 输入与输出（逐接口：参数表/校验/默认值/错误码；示例载荷）

> 说明：为前端内部 API（服务无状态）。

### I/O-1 `loadImage(file: File): Promise<ImageAsset>`

* **参数**：

  | 名称   | 类型   | 必填 | 约束                                                                         |
  | ---- | ---- | -- | -------------------------------------------------------------------------- |
  | file | File | 是  | `type` ∈ {image/png, image/jpeg, image/webp, image/svg+xml}; `size` ≤ 20MB |
* **返回**：`ImageAsset`（见类型定义）。
* **错误码**：

  | 代码            | 含义     | 建议处理      |
  | ------------- | ------ | --------- |
  | E\_FILE\_TYPE | 不支持的格式 | 弹窗+引导可用格式 |
  | E\_FILE\_SIZE | 文件过大   | 建议压缩或裁剪导入 |
  | E\_DECODE     | 解码失败   | 重试/更换文件   |

### I/O-2 `addText(payload: CreateTextPayload): Promise<TextLayer>`

* **参数校验**：

  * `fontFamilyId` 必须为内置枚举之一；`fontSize` 4–512；`strokeWidth` 0–20；`letterSpacing` -0.1–1.0em。
* **错误码**：

  | 代码                     | 含义            |
  | ---------------------- | ------------- |
  | E\_FONT\_LOAD\_TIMEOUT | 字体加载超时        |
  | E\_TEXT\_OVERFLOW      | 文本溢出（框+不自动换行） |

### I/O-3 `exportImage(options: {format:'png'|'jpeg'|'webp', quality?: number, scale?: number, background?: string|null}): Promise<Blob>`

* **默认**：`quality=0.92`（jpeg/webp），`scale=1`，`background=null`（保持透明）。
* **错误码**：

  | 代码                | 含义             |
  | ----------------- | -------------- |
  | E\_EXPORT\_MEMORY | 内存不足（建议降倍率/分片） |
  | E\_CANVAS\_SIZE   | 画布像素超限         |

### I/O-4 `exportPDF(options: {dpi?: number, background?: string|null, embedText?: boolean}): Promise<Blob>`

* **默认**：`dpi=300`，`background=#FFFFFF`，`embedText=false`（V1 位图）。
* **错误码**：同上，外加 `E_PDF_FONT`（当 `embedText=true` 时字体嵌入失败）。

### I/O-5 `saveProject(): Promise<Project>` / `loadProject(json: string|Project)`

* **错误码**：`E_PROJECT_SCHEMA`（结构非法）；`E_STORAGE`（存储失败）。

**示例载荷**（CreateTextPayload）：

```json
{
  "text": "你好，世界！",
  "fontFamilyId": "NotoSansSC",
  "fontSize": 72,
  "fill": "#111111",
  "stroke": {"color": "#ffffff", "width": 6},
  "shadow": {"x": 0, "y": 2, "blur": 6, "color": "rgba(0,0,0,0.25)"},
  "letterSpacing": 0.02,
  "lineHeight": 1.2,
  "align": "center",
  "writingMode": "horizontal",
  "effects": [
    {"type":"gradient","mode":"linear","stops":[{"pos":0,"color":"#ff7a00"},{"pos":1,"color":"#ffcc00"}]}
  ],
  "position": {"x": 540, "y": 200}
}
```

---

## 数据结构与接口（TS 类型/枚举/事件；API Schema）

```ts
// 项目与画布
type Project = {
  id: string;
  name: string;
  canvas: { width: number; height: number; dpi: 72|150|300; background?: string|null };
  layers: Layer[];
  historyLimit: number; // 默认 100
  createdAt: string; modifiedAt: string; appVersion: string;
};

type LayerBase = {
  id: string;
  type: 'image'|'text';
  x: number; y: number; rotation: number; scaleX: number; scaleY: number; opacity: number; visible: boolean;
  lock?: boolean; name?: string; blendMode?: GlobalCompositeOperation; // normal/multiply/screen...
};

type ImageLayer = LayerBase & {
  type: 'image';
  src: string; // blob:url or data:url or cache key
  naturalWidth: number; naturalHeight: number;
  clipPath?: PathSpec; filters?: ImageFilter[]; // 预留
};

type TextLayer = LayerBase & {
  type: 'text';
  text: string;
  writingMode: 'horizontal'|'vertical-rl';
  fontFamilyId: FontFamilyId;
  fontSize: number; fontWeight?: number|string; italic?: boolean;
  align: 'left'|'center'|'right'|'justify';
  letterSpacing: number; // em
  lineHeight: number; // 乘数
  fill: string; // 颜色或渐变引用
  stroke?: { color: string; width: number; miterLimit?: number };
  shadow?: { x: number; y: number; blur: number; color: string };
  background?: { color: string; padding: number; radius: number };
  effects?: EffectSpec[]; // 渐变/发光等
  textBox?: { width?: number; autoWrap: boolean };
};

type Layer = ImageLayer | TextLayer;

type ImageAsset = { url: string; width: number; height: number; mime: string; exif?: any };

type EffectSpec =
  | { type: 'gradient'; mode: 'linear'|'radial'; stops: {pos:number;color:string}[] }
  | { type: 'glow'; inner?: boolean; radius: number; strength: number; color: string }
  | { type: 'blur'; radius: number };

type FontFamilyId =
  | 'NotoSansSC' | 'NotoSerifSC' | 'LXGWWenKai' | 'ZCOOLKuaiLe' | 'MaShanZheng' | 'AlimamaFangYuan'
  | 'SystemFallback';

// 事件（发布订阅）
interface Events {
  'image:loaded': ImageAsset;
  'font:ready': { id: FontFamilyId };
  'export:progress': { phase: 'rasterize'|'compose'|'encode'|'write'; progress: number };
  'export:done': { blob: Blob; format: 'png'|'jpeg'|'webp'|'pdf' };
  'error': { code: string; message: string; detail?: any };
}
```

**字体与回退策略**

* 内置字体包（WOFF2）：`NotoSansSC`、`NotoSerifSC`、`LXGWWenKai`、`ZCOOLKuaiLe`、`MaShanZheng`（确保开源许可）。
* CSS 字体栈回退：`Noto Sans CJK SC, Source Han Sans SC, PingFang SC, Microsoft YaHei, Heiti SC, sans-serif`。
* 加载流程：

  1. 初始化时预加载 UI 字体 + `NotoSansSC` 基本字形；
  2. 文本对象使用某字体时，调用 `document.fonts.load()`；
  3. 超时 8s 触发 `E_FONT_LOAD_TIMEOUT`，回退到 `NotoSansSC` 并提示。

---

## 业务规则（幂等/一致性/分页/速率/多租户/权限）

* **幂等**：同一工程状态下，多次导出（同格式/倍率/背景）产出一致文件；字体回退路径相同则哈希一致。
* **一致性**：渲染采用单一源（Fabric Canvas 状态）；预览与导出共用渲染管线（导出仅倍率改变与离屏）。
* **速率限制**：无服务端；UI 限制同时导出任务 ≤ **1**；批量顺序执行。
* **多租户/权限**：本地应用，无登录；文件操作遵循浏览器沙盒权限。
* **存储**：本地 `IndexedDB`（工程、字体缓存）；配额占用上限 **200 MB**，超限提示清理。

---

## 非功能需求（性能P95/安全/可伸缩/兼容/可观测 指标化）

* **性能目标（桌面 i5/8GB/1080p，Chrome 最新）**：

  * 画布交互延迟 P95 < **16 ms**/帧（\~60 FPS）。
  * 添加文字到可视稳定 P95 < **50 ms**。
  * 导出 3000×3000 PNG P95 < **2.5 s**；6000×6000 P95 < **6 s**（可能触发分片）。
* **内存**：导出时内存峰值 ≤ **1.2×** 目标位图大小（使用离屏与分片策略）。
* **安全/隐私**：不上传任何用户内容；https 托管；子资源完整性（SRI）校验字体与脚本；CSP 最小化。
* **兼容**：Chrome 100+、Edge 100+、Safari 15.4+、Firefox 100+；移动端提供只读预览与轻编辑（推荐桌面）。
* **可观测**：Web Vitals + 自定义埋点（仅匿名、可选同意）；关键事件：导入/导出耗时、失败码、字体超时比。

---

## 示例与伪代码（时序图/关键算法/渲染或导出流程）

```mermaid
sequenceDiagram
  participant U as 用户
  participant UI as UI/状态
  participant CAN as Fabric Canvas
  participant FONT as FontLoader
  participant EXP as Exporter

  U->>UI: 上传图片
  UI->>CAN: add ImageLayer
  U->>UI: 添加文本并选择字体
  UI->>FONT: load(fontFamilyId)
  FONT-->>UI: ready/timeout
  UI->>CAN: add TextLayer (应用字效)
  U->>EXP: 导出 PNG/PDF
  EXP->>CAN: 离屏渲染(scale)
  CAN-->>EXP: 位图
  EXP-->>U: Blob（保存）
```

**关键导出流程（伪代码）**

```ts
async function exportImage({format, quality=0.92, scale=1, background=null}) {
  const {width, height} = project.canvas;
  const offscreen = new fabric.StaticCanvas(null, { width: width*scale, height: height*scale });
  offscreen.loadFromJSON(serializeCanvas(project, {scale}));
  if (background !== null) fillBackground(offscreen, background);
  const blob = await canvasToBlob(offscreen, format, quality);
  return blob;
}

async function exportPDF({dpi=300, background='#FFFFFF', embedText=false}) {
  const pxPerInch = dpi; const inchW = project.canvas.width / pxPerInch; const inchH = project.canvas.height / pxPerInch;
  const imgBlob = await exportImage({format:'png', quality:1, scale:1, background});
  const pdf = await PDFLib.create();
  const page = pdf.addPage([inchW*72, inchH*72]); // PDF 点
  const img = await pdf.embedPng(await imgBlob.arrayBuffer());
  page.drawImage(img, { x:0, y:0, width: inchW*72, height: inchH*72 });
  return new Blob([await pdf.save()], { type: 'application/pdf' });
}
```

---

## 测试矩阵（功能/边界/性能/兼容；通过标准）

| 类别 | 用例            | 输入             | 期望                     |
| -- | ------------- | -------------- | ---------------------- |
| 导入 | 大小/格式校验       | 21MB JPEG      | 拒绝，E\_FILE\_SIZE       |
| 导入 | EXIF 旋转       | iPhone 竖照      | 自动矫正为正向                |
| 文本 | 中文不乱码         | “重庆火锅🍲”       | 正确显示汉字+表情；无方框          |
| 文本 | 字体回退          | 选用不含字形字体       | 8s 超时回退 NotoSansSC，有提示 |
| 文本 | 竖排            | “中国制造”         | 自上而下排列，标点旋转合理          |
| 文本 | 渐变+描边         | 红到黄线性渐变        | 预览与导出一致                |
| 文本 | 超长换行          | 1000 字 + 固定宽度  | 自动换行，不溢出边界             |
| 动效 | 打字机预览         | 10s 文本动画       | 预览流畅；导出静态帧正确           |
| 导出 | PNG 透明        | 背景 null        | 透明像素保留                 |
| 导出 | JPEG 质量       | q=0.7/0.92/1.0 | 体积与质量随 q 变化            |
| 导出 | PDF 尺寸        | A4\@300DPI     | mm 尺寸与像素换算正确           |
| 导出 | 超大画布          | 8000×8000 @2×  | 触发分片或降级；无崩溃            |
| 性能 | 3000×3000 PNG | 桌面环境           | ≤2.5s 完成               |
| 兼容 | Safari 版      | 竖排/字体加载        | 行为一致或有已知降级说明           |

通过标准：全部用例通过；缺陷按严重级别 P0=阻断、P1=关键、P2=一般；P0 零容忍。

---

## 风险与降级（触发条件→回退策略→监控指标）

* **字体过大/加载慢** → 只在使用时加载；超时回退 `NotoSansSC` → 记录 `font_timeout_rate`。
* **内存不足（超大导出）** → 分片渲染（切片 2048–4096px）、或自动降倍率到最近安全值 → 记录 `export_oom_rate`、`auto_downscale_count`。
* **Safari 字体渲染差异** → 强制栅格化字效；关闭某些合成模式 → `safari_degrade_flag`。
* **SVG 导入复杂路径** → 统一栅格化；提示细节损失 → `svg_rasterize_count`。
* **动画导出需求增长** → V2 实现 GIF/WebM：Canvas 捕获流 + WebCodecs 或 gif-encoder；若不支持则禁用按钮。

---

## 待补充信息（阻断项与决策点）

1. 默认中文+浅色主题。

2. 默认本地
4. 移动端编辑深度：仅预览
5. 需要水印功能（显式/隐式）与版权提示 
6. PDF 需要矢量文字保留与可复制文本？（涉及子集化嵌入与复杂排版）。
7. 动效导出是否暂不纳入 V1。

