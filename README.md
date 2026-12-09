# 照片明信片 / Photo Postcard

在浏览器里把一张普通照片修一修，配上白边和一句诗，再按原图分辨率导出。修图、配色和排版都在本地完成，不需要装 Python，也不需要会写代码。

Retouch an ordinary photo in the browser, set it in a white margin with a line of poetry, and download it at the original resolution. Grading, color transfer, and layout all run on your machine.

![中文界面](docs/screenshots/ui-zh.png)

![English interface](docs/screenshots/ui-en.png)

示例成片（漓江，柔光清晨，王维《终南别业》，中英）：

![明信片示例](docs/screenshots/postcard-example.jpg)

同一张成片加上韩文和日文，用来确认这三种文字都能画出来：

![四种语言](docs/screenshots/postcard-languages.jpg)

手机上界面会改成上下排列。窄屏截图：`docs/screenshots/ui-mobile.png`。

## 运行

需要 Node.js 20 或更新版本。在这个目录里执行：

```bash
npm install && npm start
```

然后打开 [http://127.0.0.1:5173](http://127.0.0.1:5173)。

可以拖进自己的 JPEG 或 PNG，也可以先点「漓江示例」「暖色示例」「人像示例」。

Node.js 20 or newer. From this directory:

```bash
npm install && npm start
```

Then open [http://127.0.0.1:5173](http://127.0.0.1:5173). Drop in a JPEG or PNG, or start from the Li River, warm-light, or portrait sample.

## 功能

- **影调滑块**：曝光（±100 约等于 ±2 档）、对比、饱和、色温、色调、高光、阴影、锐化、暗角。调完还能再改。
- **一键预设**：柔光清晨、黄金时刻、胶片、冷调电影、日系清透、黑白。预设会换掉滑块，叠在色彩迁移之上。
- **参照样片**：上传一张喜欢的照片，用 Lab 色彩统计（Reinhard）或直方图匹配把它的颜色迁过来，强度可调。迁移之后滑块仍然有效。
- **肤色柔化**：可选。只模糊检测到的肤色，并尽量保住轮廓。没有人脸时几乎看不出变化。
- **明信片边框**：四边各自调像素，也可以四边联动；边框颜色自选。
- **题字**：内置古诗词和短句，每句都有中文、英文、韩文、日文。可选语言、字体（宋体、黑体、行书）、字号、颜色、放在哪一条边、对齐，以及要不要印作者。
- **字体**：打包了 Noto Serif SC、Noto Serif JP、Noto Sans KR、Noto Sans SC、Noto Serif 和马善政楷书，中日韩都能画。
- **预览和导出**：预览是缩小的，下载的 JPG / PNG 按原图像素再加上边框，不把照片缩小。

## 可选的 AI

设置里可以填 [OpenRouter](https://openrouter.ai/keys) 的 API 密钥。不填也能用上面的全部功能。密钥只存在这台浏览器的 localStorage 里。只有点「根据照片建议一句」或「估计成滑块」时，照片才会发给 `https://openrouter.ai/api/v1/chat/completions`。

免费模型也要密钥。免费额度大约每分钟 20 次、每天 50 次。主模型返回 429、空回复或无法解析的文字时，会按顺序试备用模型。

2026-12-09 实测过的默认模型（都可以在设置里改）：

| 用途 | 默认 | 备用 |
| --- | --- | --- |
| 看图、风格词 | `meta/muse-ember-1.1:free` | `nvidia/nemotron-3.5-super-vl:free`，`particle-ai/particle-1:free` |
| 写诗和翻译 | `nvidia/nemotron-3-ultra-550b-a55b:free` | `meta/muse-ember-1.1:free`，`nvidia/nemotron-3.5-lightning:free` |

这几条是实测结论，不是猜测：

- 看图模型会把冷暖看错。曝光、对比、饱和、色温改由像素测量；模型只提供风格词，用来估计色调、高光、阴影、锐化和暗角。
- 写诗的默认模型只能读文字，而且常常要一分钟左右。界面会一直显示「正在看照片 / 正在写诗」和已等待的秒数。程序先用看图模型写两句描述，再把描述交给写诗模型。若把写诗模型换成能看图的 `meta/muse-ember-1.1:free`，就只发一次请求。
- 模型常把作者和篇名写错。返回的诗句会对照内置诗库：对上了就改用诗库里的原文、译文和作者；对不上就去掉那条署名。
- OpenRouter 的免费目录里没有改图或生图模型。修图和版式全部在本地完成。
- 推理模型如果 `max_tokens` 太小会返回空内容。请求固定带上至少 6000。

An OpenRouter key is optional and stays in this browser. Free models still require a key, and the free tier is about 20 requests per minute and 50 per day. A 429, an empty reply, or unparseable text falls through to the next model.

Checked on 9 Dec 2026: vision defaults to `meta/muse-ember-1.1:free` (backups `nvidia/nemotron-3.5-super-vl:free`, `particle-ai/particle-1:free`). Those models misjudge warmth, so exposure, contrast, saturation, and warmth are measured from pixels; the model only supplies style words for tint, highlights, shadows, sharpness, and vignette. Poems default to `nvidia/nemotron-3-ultra-550b-a55b:free`, which is text-only and often takes about a minute, with a visible wait. A vision model describes the photo first. Poet and title are checked against the built-in list. There is no free image-editing model, so retouching stays local. Requests send `max_tokens` of at least 6000 so reasoning models do not come back empty. Change the ids in Settings, or the defaults in `src/core/ai.ts`.

## 给以后的命令行或 agent 用

图像处理不依赖网页，入口是 `src/core/index.ts`：

```ts
import { processPhoto, composeBorders, measureLook, suggestCaption } from './src/core/index.ts'
```

`processPhoto` 接收 `{ width, height, data: Uint8ClampedArray }`，做色彩迁移、滑块、肤色柔化和暗角。`composeBorders` 加边。`measureLook` 从像素估计曝光、对比、饱和、色温。`suggestCaption` 和 `analyzeReferenceStyle` 负责 OpenRouter，调用方自己准备 JPEG data URL，并可以传入 `fetch`。

已经有一个不画文字的命令行（文字排版仍在浏览器里，因为要字体）：

```bash
npm run cli -- --input public/samples/landscape.jpg --output postcard.jpg \
  --preset morning --top 48 --bottom 160 --left 48 --right 48
```

`--measure` 会打印像素测得的曝光、对比、饱和和色温。`--reference`、`--method lab-stats|histogram`、`--strength` 做色彩迁移。支持 JPEG 和 PNG。

The same functions are the stable core for a later CLI or agent skill. `npm run cli` already grades and frames a JPEG or PNG. Caption drawing stays in the browser, where the CJK fonts are loaded.

## 测试

```bash
npm test
```

覆盖滑块、Lab 往返、两种色彩迁移、肤色遮罩、边框几何、诗库作者校正、本地冷暖测量（忽略模型给的色温数字），以及 429 / 空回复时的模型切换和 `max_tokens >= 6000`。

## 示例照片

见 [public/samples/ATTRIBUTION.md](public/samples/ATTRIBUTION.md)。漓江照片 Dan Lundberg，暖色照片 Susanne Nilsson，人像 Ferdinand Reus，均为 CC BY-SA 2.0。

## 路线图

- 常用冲印尺寸和出血
- 更多诗，以及自己的句子收藏
- 邮票、邮戳
- 命令行也能画中日韩文字
- 包成 agent skill 时直接调用 `src/core`
- 如果以后免费目录里出现改图模型，再考虑接到同一套滑块后面。截至 2026-12-09 还没有。
