# 照片明信片 / Photo Postcard

在浏览器里把一张普通照片修一修，配上白边和一句诗，再导出。修图、配色和排版都在本地完成，不需要装 Python，也不需要会写代码。

手机直接打开：**[https://alex021021.github.io/photo-postcard/](https://alex021021.github.io/photo-postcard/)**

Retouch an ordinary photo in the browser, set it in a white margin with a line of poetry, and download it. Grading, color transfer, and layout all run on your machine. On a phone, open **[https://alex021021.github.io/photo-postcard/](https://alex021021.github.io/photo-postcard/)**.

![中文界面](docs/screenshots/ui-zh.png)

![English interface](docs/screenshots/ui-en.png)

示例成片（漓江，柔光清晨，王维《终南别业》，中英）：

![明信片示例](docs/screenshots/postcard-example.jpg)

同一张成片加上韩文和日文，用来确认这三种文字都能画出来：

![四种语言](docs/screenshots/postcard-languages.jpg)

手机上界面会改成上下排列。窄屏截图：`docs/screenshots/ui-mobile.png`。

## 在手机上用

用 Safari 或 Chrome 打开 [https://alex021021.github.io/photo-postcard/](https://alex021021.github.io/photo-postcard/)。可以加到主屏幕，下次就不用找链接。

1. 点「选择照片」从相册选，或点「拍照」用相机拍。也可以先打开漓江、人像或暖色示例。
2. 滑块的可点区域有大约 44 像素高，手指拖得动。边框、字体和语言开关同样按手指的大小留了空隙。
3. 点「下载 JPG」或「下载 PNG」。
   - **iPhone：** Safari 经常忽略这种下载链接。页面会打开「保存到手机」：点「分享保存」放进照片，或长按图片选「存储图像」，也可以「在新标签页打开」再保存。
   - **Android：** Chrome 会直接开始下载。如果下载列表里没有文件，用同一个面板里的分享或新标签页。
4. 设置里的 OpenRouter 密钥只存在这台手机的浏览器里（localStorage）。仓库和 GitHub Actions 里都没有这把密钥，工作流也不会读取它。不填密钥，修图和明信片都能用。

预览最长边是 1200 像素。导出尽量保持照片原来的像素。iOS Safari 能稳定绘制的画布大约是边长 4096、总像素 16,777,216。一张 12MP 照片（约 4032×3024）在加上白边之后如果还在这个范围里，就按原图导出；默认白边会让横构图的 12MP 成片宽大约 4334 像素，这时整张明信片（照片、白边和字一起）会缩到长边 4096 以内，仍然超过一千万像素。更大的照片（例如 48MP）会在解码后先缩小到这个上限再编辑，避免手机浏览器因为内存被关掉。成片尺寸显示在预览下面，被缩小的时候会注明「已按画布上限缩小」。

## On a phone

Open [https://alex021021.github.io/photo-postcard/](https://alex021021.github.io/photo-postcard/) in Safari or Chrome. Add it to the home screen if you want it one tap away.

1. Tap **Choose photo** for the gallery, or **Take photo** for the camera. The Li River, portrait, and warm samples are on the page as well.
2. Slider hit areas are about 44px tall, so a finger can drag them. Border fields, font choices, and language toggles use the same touch size.
3. Tap **Download JPG** or **Download PNG**.
   - **iPhone:** Safari often ignores a download link for this kind of file. A **Save on this phone** sheet opens: tap **Share to save** to put it in Photos, long-press the picture and choose Save Image, or **Open in a new tab** and save from there.
   - **Android:** Chrome starts the download. If the file does not show up, use Share or the new tab in the same sheet.
4. An OpenRouter key typed into Settings stays in that browser's localStorage only. It is not in the repository, and the GitHub Actions workflow does not read a key. The retouch and postcard tools work with no key.

The preview long edge is 1200px. Export keeps the photo's own pixels when the finished card fits on a phone canvas. iOS Safari reliably paints canvases up to 4096px on a side and 16,777,216 pixels. A 12MP photo (about 4032×3024) exports at the original size when the white border stays inside that limit. The default border makes a landscape 12MP card about 4334px wide, so the whole card — photo, border, and type — is scaled to a 4096px long edge, still above ten megapixels. Larger photos (for example 48MP) are reduced to that cap as they are decoded, so the browser tab is not killed for memory. The size under the preview says when this happened.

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
- **影调预设**：分三组。经典（原片、柔光清晨、黄金时刻、胶片、冷调电影、日系清透、黑白），电影感（王家卫、韦斯·安德森、橙青、矩阵绿、艾米莉、是枝裕和、张艺谋红），杂志与获奖（波特拉、维尔维亚、国家地理、马格南、风光）。这些是滑块参数做出的近似，不是电影或杂志的原片，仓库里也不放那些图片。缩略图用自带的示例照片现算。喜欢某一幕，把截图当作参考图上传即可。
- **参照样片**：上传一张喜欢的照片，用 Lab 色彩统计（Reinhard）或直方图匹配把它的颜色迁过来，强度可调。迁移之后滑块仍然有效。
- **肤色柔化**：可选。只模糊检测到的肤色，并尽量保住轮廓。没有人脸时几乎看不出变化。
- **双层边框**：内框四边各自调像素，文字写在内框里。外面再加一圈外框，宽度统一。内框、外框和字色各有二十多种明信片常用色（象牙、奶油、牛皮、炭黑、海军蓝、酒红、森绿、橄榄、鼠尾草、灰玫瑰、赤陶、芥末、薰衣草、石板蓝、棕褐等），也可以用取色器选任意颜色。字色如果和内框太接近，会自动改成深色或浅色，保证能读。
- **排字方向**：横排或竖排的开关在「题字」那一栏的前面。竖排时中文和日文自上而下、列从右到左，标点用竖排字形。传统蒙古文本身就是竖写，列从左到右。英文、藏文、阿拉伯文、泰文等整行旋转。选了某种文字才加载对应字体。
- **题字**：可以从诗库选，也可以点「自己写」自己打字或粘贴。自己写的句子同样能翻译、横排或竖排、放在任意一边，并调整字体。最近写过的句子记在这台浏览器里。竖排时中文和日文自上而下、列从右到左，标点用竖排字形；英文、法文和韩文改成整行旋转。可以调字体（宋体、黑体、行书）、字号、颜色、行距和对齐。选竖排且还没手动改过边框时，靠右的白边会自动加宽。
- **文字库**：条目放在 `src/data/library/*.json`。每条有 id、category、lang、text、translations（至少中文和英文）、author、source、year、tags。时调里的换行会按行排。没有年份的条目不显示年份。类别有古诗、新诗、俳句、时调、西诗、谚语、行旅、电影、歌词。语言还可以选拉丁语、梵语、土耳其语、波斯语、斯瓦希里语、爱尔兰语、希腊语、希伯来语。AI 只翻译勾选的语言。
- **一键翻译**：在题字里点「翻译」，把当前这句译成已勾选的其他语言。每条译文可以改，取消勾选就不再印到明信片上。顺序是：诗库里已有的译文优先；没有的走免密钥的 [MyMemory](https://mymemory.translated.net/doc/spec.php)（`api.mymemory.translated.net`，匿名大约每天 5000 字符，按 IP 计）；设置里保存了 OpenRouter 密钥并勾选「文学翻译」时，改用免费模型，失败再退回 MyMemory。译文缓存在这台浏览器的 localStorage。传统蒙古文先译成西里尔蒙古语，再用 [gege-converter](https://github.com/gege-mn/gege-converter)（MIT）转成传统蒙古文，这是词典转写，请核对。某个语言译不出来时那一栏会标明，其他语言照常留下。照片不会因为翻译被上传。
- **字体**：打包了 Noto Serif SC、Noto Serif JP、Noto Sans KR、Noto Sans SC、Noto Serif 和马善政楷书，中日韩都能画。
- **预览和导出**：预览是缩小的。下载的 JPG / PNG 按原图像素再加上边框；只有成片超过手机画布上限（边长 4096、约 1677 万像素）时才整张缩小。详见上面「在手机上用」。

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

Presets are grouped: Classic, Film looks (inspired by Wong Kar-wai, Wes Anderson, an orange-and-teal grade, The Matrix, Amélie, Kore-eda, and Zhang Yimou), and Magazine & awards (Portra, Velvia, National Geographic, Magnum, landscape). They are slider grades, not film stills or magazine photos, and the repo does not ship those pictures. Thumbnails are rendered from the bundled sample. Upload your own screenshot of a scene as the reference photo.

The postcard has two borders. The inner border is still sized per side and holds the words. The outer border has one width and its own color. The inner border, the outer border, and the type each offer the same set of more than twenty postcard colors (ivory, cream, kraft, charcoal, navy, burgundy, forest, olive, sage, dusty rose, terracotta, mustard, lavender, slate blue, sepia, and others), plus a color picker for any other color. If the type is too close to the inner border, it switches to a dark or light ink so it stays readable.

**Write my own** sits above the library. A typed or pasted line can be translated, set horizontally or vertically, and placed on any side, with the same fonts as a library line. Recent custom lines stay in this browser.

The horizontal / vertical control sits above the caption section. Vertical Chinese and Japanese run top to bottom in right-to-left columns. Traditional Mongolian stays in its own vertical writing, columns left to right. Arabic and the other new scripts rotate as a line in vertical mode, and Arabic stays right to left when horizontal. Fonts for Tibetan, Mongolian, Arabic, Thai, Devanagari, Cyrillic, and Vietnamese load only after that language is selected.

Library entries live in `src/data/library/*.json` with id, category, lang, text, translations (zh and en, plus any other language), author, source, year, and tags. Line breaks inside an entry, such as a sijo, are drawn as separate lines. A missing year is left off the card. Categories include classical and modern poems, haiku, sijo, western verse, proverbs, travel, film, and lyrics. Languages also include Latin, Sanskrit, Turkish, Persian, Swahili, Irish, Greek, and Hebrew. An AI suggestion is translated only into the languages that are on.

**Translate** turns the current line into the other checked languages. Each result stays editable, and unchecking a language takes it off the card. A translation already stored on the library entry is used first. Anything missing goes to [MyMemory](https://mymemory.translated.net/doc/spec.php) (`api.mymemory.translated.net`), which needs no key and allows about 5,000 characters a day per IP address. If an OpenRouter key is saved and **Literary translation** is checked, a free model translates instead, and a failure falls back to MyMemory. Results are cached in this browser's localStorage. Traditional Mongolian is translated into Cyrillic first, then converted with [gege-converter](https://github.com/gege-mn/gege-converter) (MIT). That converter is a dictionary, so the line should be checked. A language that cannot be translated is marked and the others are kept. Translation does not upload the photo.

Firefox Translations ([mozilla/translations](https://github.com/mozilla/translations), Bergamot WASM, MPL-2.0) was not used: each direction is a 15–40 MB download, and the model list does not cover Tibetan, Mongolian, or Sanskrit. [transformers.js](https://github.com/xenova/transformers.js) with NLLB-200 does cover those scripts, but the model is hundreds of megabytes, which is a poor fit for a phone on a static page. LibreTranslate and Argos need a server, and the public language packs also miss those scripts. MyMemory answered `bo`, `sa`, and `mn` from the browser on 10 Dec 2026. The only app language it does not take directly is traditional Mongolian (`mn-mong`), which is the Cyrillic conversion above.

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

覆盖滑块、预设分组、竖排（右起列、竖排标点、拉丁文和韩文旋转）、边框加宽、诗库作者校正、电影和歌词的短句与署名、只要求所选语言的提示词、翻译（诗库优先、MyMemory、OpenRouter 回退、传统蒙古文转写、额度用尽）、Lab 往返、两种色彩迁移、肤色遮罩、本地冷暖测量，以及 429 / 空回复时的模型切换和 `max_tokens >= 6000`。

The tests also cover preset groups, vertical layout (right-to-left columns, vertical punctuation, rotated Latin and Korean), the widened side border, short attributed film lines and lyrics, and a prompt that asks only for the selected languages.

## 示例照片

见 [public/samples/ATTRIBUTION.md](public/samples/ATTRIBUTION.md)。漓江照片 Dan Lundberg，暖色照片 Susanne Nilsson，人像 Ferdinand Reus，均为 CC BY-SA 2.0。

## 路线图

- 常用冲印尺寸和出血
- 更多诗，以及自己的句子收藏
- 邮票、邮戳
- 命令行也能画中日韩文字
- 包成 agent skill 时直接调用 `src/core`
- 如果以后免费目录里出现改图模型，再考虑接到同一套滑块后面。截至 2026-12-09 还没有。

## 发布到 GitHub Pages

推送到 `main` 时，`.github/workflows/pages.yml` 会安装依赖、跑 `npm test`，用 `actions/configure-pages` 读到的 base path 执行 `npm run build`（这个仓库是 `/photo-postcard/`，样图、字体和打包出来的脚本都带这个前缀），再用 `actions/upload-pages-artifact` 和 `actions/deploy-pages` 发布。工作流里没有密钥。

**第一次部署之前**，要在仓库里打开 Settings → Pages → Build and deployment → Source，选 **GitHub Actions**。`actions/configure-pages` 默认用 `GITHUB_TOKEN`，不能替你打开 Pages（自动打开需要另外的管理员令牌，这个仓库没有放）。没选这项时，第一次部署会失败；选好之后重新跑那次工作流，或再推一次 `main`，网站就会出现在 [https://alex021021.github.io/photo-postcard/](https://alex021021.github.io/photo-postcard/)。

## Deploying to GitHub Pages

A push to `main` runs `.github/workflows/pages.yml`: install, `npm test`, `npm run build` with the base path from `actions/configure-pages` (`/photo-postcard/` for this repo, so sample photos, fonts, and bundled scripts load under that prefix), then `actions/upload-pages-artifact` and `actions/deploy-pages`. The workflow has no secrets.

**Before the first deploy**, set Settings → Pages → Build and deployment → Source to **GitHub Actions**. `actions/configure-pages` uses the default `GITHUB_TOKEN` and will not turn Pages on for you (doing that automatically needs a separate admin token, which this repo does not store). Until that source is selected, the first deploy fails. After you select it, re-run the workflow or push to `main` again. The site is [https://alex021021.github.io/photo-postcard/](https://alex021021.github.io/photo-postcard/).
