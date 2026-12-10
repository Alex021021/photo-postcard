import type { PoemLang } from './types'

export type LibraryCategory = 'poem' | 'film' | 'lyric'

export interface PoemLines {
  zh: string
  en: string
  ko: string
  ja: string
  fr?: string
}

export interface Poem {
  id: string
  category?: LibraryCategory
  year?: number
  authorZh: string
  authorEn: string
  titleZh: string
  titleEn: string
  /** Speaker or singer when it is not the same as the author credit. */
  speakerZh?: string
  speakerEn?: string
  lines: PoemLines
  /** Extra phrases that should resolve to this entry. */
  also?: readonly string[]
}

export const POEMS: readonly Poem[] = [
  {
    id: 'wang-yue-home',
    authorZh: '李白',
    authorEn: 'Li Bai',
    titleZh: '静夜思',
    titleEn: 'Quiet Night Thoughts',
    lines: {
      zh: '举头望明月，低头思故乡。',
      en: 'I lift my eyes to the bright moon, then lower them, thinking of home.',
      ko: '고개 들어 밝은 달을 보고, 고개 숙여 고향을 생각한다.',
      ja: '頭を上げて明月を望み、頭を下げて故郷を思う。',
    },
    also: ['举头望明月', '低头思故乡'],
  },
  {
    id: 'chuang-qian',
    authorZh: '李白',
    authorEn: 'Li Bai',
    titleZh: '静夜思',
    titleEn: 'Quiet Night Thoughts',
    lines: {
      zh: '床前明月光，疑是地上霜。',
      en: 'Moonlight at the bedside; I wonder if it is frost on the ground.',
      ko: '침대 앞의 달빛, 땅 위의 서리인가 싶구나.',
      ja: '床前の月光、地に降りた霜かと疑う。',
    },
    also: ['床前明月光', '疑是地上霜'],
  },
  {
    id: 'hai-nei',
    authorZh: '王勃',
    authorEn: 'Wang Bo',
    titleZh: '送杜少府之任蜀州',
    titleEn: 'Seeing a Friend Off to Shu',
    lines: {
      zh: '海内存知己，天涯若比邻。',
      en: 'A true friend somewhere in the world, and the far horizon feels close.',
      ko: '세상에 마음이 통하는 벗이 있으니, 하늘 끝도 이웃과 같다.',
      ja: '海の内に知己あり、天の涯も隣のように近い。',
    },
  },
  {
    id: 'geng-shang',
    authorZh: '王之涣',
    authorEn: 'Wang Zhihuan',
    titleZh: '登鹳雀楼',
    titleEn: 'Climbing Stork Tower',
    lines: {
      zh: '欲穷千里目，更上一层楼。',
      en: 'To see a thousand miles, climb one story higher.',
      ko: '천 리를 끝까지 보려면, 한 층 더 올라서라.',
      ja: '千里の眺めを極めたいなら、もう一階上へ。',
    },
  },
  {
    id: 'ye-huo',
    authorZh: '白居易',
    authorEn: 'Bai Juyi',
    titleZh: '赋得古原草送别',
    titleEn: 'Grass on the Ancient Plain',
    lines: {
      zh: '野火烧不尽，春风吹又生。',
      en: 'Wildfire never burns it all away; the spring wind raises it again.',
      ko: '들불이 다 태우지 못하고, 봄바람이 불면 다시 돋는다.',
      ja: '野火にも焼き尽くされず、春風が吹けばまた芽吹く。',
    },
  },
  {
    id: 'jue-ding',
    authorZh: '杜甫',
    authorEn: 'Du Fu',
    titleZh: '望岳',
    titleEn: 'Gazing at the Peak',
    lines: {
      zh: '会当凌绝顶，一览众山小。',
      en: 'I shall stand on the highest peak and see the other mountains small.',
      ko: '반드시 정상에 올라, 뭇 산이 작게 내려다보이게 하리라.',
      ja: 'いつか必ず絶頂に立ち、見渡せば山々は小さく見える。',
    },
  },
  {
    id: 'ming-yue-wen',
    authorZh: '苏轼',
    authorEn: 'Su Shi',
    titleZh: '水调歌头',
    titleEn: 'Prelude to Water Melody',
    lines: {
      zh: '明月几时有，把酒问青天。',
      en: 'When will the bright moon come? Wine in hand, I ask the blue sky.',
      ko: '밝은 달은 언제 뜨는가, 술잔을 들고 푸른 하늘에 묻는다.',
      ja: '明月はいつの日にある、杯を手に青空へ問う。',
    },
  },
  {
    id: 'shan-zhong',
    authorZh: '陆游',
    authorEn: 'Lu You',
    titleZh: '游山西村',
    titleEn: 'Visiting a Village West of the Mountain',
    lines: {
      zh: '山重水复疑无路，柳暗花明又一村。',
      en: 'Hills and streams seem to end the path; willows and flowers open on another village.',
      ko: '산 겹치고 물길 꺾여 길이 끊긴 듯하더니, 버드나무 그늘과 꽃 너머 또 마을이 나타난다.',
      ja: '山かさなり水めぐりて道絶ゆと思えば、柳暗く花明るくまた一つの村。',
    },
  },
  {
    id: 'luo-xia',
    authorZh: '王勃',
    authorEn: 'Wang Bo',
    titleZh: '滕王阁序',
    titleEn: 'Preface to the Pavilion of the Prince of Teng',
    lines: {
      zh: '落霞与孤鹜齐飞，秋水共长天一色。',
      en: 'Sunset clouds fly with a lone duck; autumn water and the far sky share one color.',
      ko: '저녁놀이 외로운 물새와 함께 날고, 가을 물은 먼 하늘과 한빛이다.',
      ja: '落ちゆく霞は一羽の鴨と飛び、秋の水は長い空と同じ色。',
    },
  },
  {
    id: 'cai-ju',
    authorZh: '陶渊明',
    authorEn: 'Tao Yuanming',
    titleZh: '饮酒·其五',
    titleEn: 'Drinking Wine, No. 5',
    lines: {
      zh: '采菊东篱下，悠然见南山。',
      en: 'Picking chrysanthemums by the eastern hedge, I see the southern hills, unhurried.',
      ko: '동쪽 울타리 아래에서 국화를 따며, 한가로이 남산을 바라본다.',
      ja: '東の垣根で菊を摘めば、ゆったりと南山が目に入る。',
    },
  },
  {
    id: 'da-mo',
    authorZh: '王维',
    authorEn: 'Wang Wei',
    titleZh: '使至塞上',
    titleEn: 'On Mission to the Frontier',
    lines: {
      zh: '大漠孤烟直，长河落日圆。',
      en: 'One straight plume of smoke over the vast desert; a round sun setting on the long river.',
      ko: '넓은 사막에 외로운 연기 곧게 서고, 긴 강 위로 해는 둥글게 진다.',
      ja: '大砂漠に一筋の煙がまっすぐ立ち、長い川に沈む日は丸い。',
    },
  },
  {
    id: 'chun-xiao',
    authorZh: '孟浩然',
    authorEn: 'Meng Haoran',
    titleZh: '春晓',
    titleEn: 'Spring Dawn',
    lines: {
      zh: '春眠不觉晓，处处闻啼鸟。',
      en: 'Asleep in spring, I do not notice the dawn; everywhere, birds are singing.',
      ko: '봄잠에 새벽이 온 줄 모르고, 어디서나 새 우는 소리가 들린다.',
      ja: '春の眠りに夜明けを知らず、いたるところで鳥の声。',
    },
  },
  {
    id: 'xing-yuan',
    authorZh: '王维',
    authorEn: 'Wang Wei',
    titleZh: '终南别业',
    titleEn: 'My Cottage at Mount Zhongnan',
    lines: {
      zh: '行到水穷处，坐看云起时。',
      en: 'I walk to where the stream ends, and sit to watch the clouds rise.',
      ko: '물이 끝나는 곳까지 걸어가, 앉아 구름이 피어오르는 것을 본다.',
      ja: '水の尽きるところまで歩き、座って雲の湧くのを見る。',
    },
  },
  {
    id: 'jing-ting',
    authorZh: '李白',
    authorEn: 'Li Bai',
    titleZh: '独坐敬亭山',
    titleEn: 'Sitting Alone on Jingting Mountain',
    lines: {
      zh: '相看两不厌，只有敬亭山。',
      en: 'Never tiring of each other: only Jingting Mountain and I.',
      ko: '서로 보아도 질리지 않는 것은, 오직 경정산뿐이다.',
      ja: '向かい合って飽きないのは、敬亭山だけだ。',
    },
  },
  {
    id: 'hai-shang',
    authorZh: '张九龄',
    authorEn: 'Zhang Jiuling',
    titleZh: '望月怀远',
    titleEn: 'Gazing at the Moon',
    lines: {
      zh: '海上生明月，天涯共此时。',
      en: 'A bright moon rises from the sea; far apart, we share this hour.',
      ko: '바다 위로 밝은 달이 뜨고, 하늘 끝에서도 이 시각을 함께한다.',
      ja: '海の上に明月が昇り、天の涯でも今この時を共にする。',
    },
  },
  {
    id: 'han-jiang',
    authorZh: '柳宗元',
    authorEn: 'Liu Zongyuan',
    titleZh: '江雪',
    titleEn: 'River Snow',
    lines: {
      zh: '孤舟蓑笠翁，独钓寒江雪。',
      en: 'In a lone boat, an old man in a straw cape fishes the snowy river.',
      ko: '외딴 배의 도롱이 노인, 눈 내리는 차가운 강에서 홀로 낚시한다.',
      ja: '蓑笠の翁が小舟にひとり、雪の寒江で釣る。',
    },
  },
  {
    id: 'ci-xin',
    authorZh: '苏轼',
    authorEn: 'Su Shi',
    titleZh: '定风波',
    titleEn: 'Calming the Wind and Waves',
    lines: {
      zh: '此心安处是吾乡。',
      en: 'Where the heart finds peace, that place is home.',
      ko: '마음이 편안한 곳이 바로 나의 고향이다.',
      ja: 'この心の安らぐところが、私の故郷。',
    },
  },
  {
    id: 'chu-jian',
    authorZh: '纳兰性德',
    authorEn: 'Nalan Xingde',
    titleZh: '木兰花令',
    titleEn: 'To the Tune of Magnolia',
    lines: {
      zh: '人生若只如初见。',
      en: 'If only life could stay as it was at first meeting.',
      ko: '삶이 그저 처음 만나던 그때 같다면.',
      ja: '人生がただ初対面のときのままであれば。',
    },
  },
  {
    id: 'sui-yue',
    authorZh: '',
    authorEn: '',
    titleZh: '',
    titleEn: '',
    lines: {
      zh: '岁月静好。',
      en: 'May the years stay quiet and kind.',
      ko: '세월이 고요하고 곱기를.',
      ja: '歳月よ、静かであれ。',
    },
  },
  {
    id: 'yi-hua',
    authorZh: '',
    authorEn: '',
    titleZh: '',
    titleEn: '',
    lines: {
      zh: '一花一世界。',
      en: 'One flower, one world.',
      ko: '꽃 한 송이에 하나의 세계.',
      ja: '一輪の花に、一つの世界。',
    },
  },
  {
    id: 'feng-yin',
    authorZh: '',
    authorEn: '',
    titleZh: '',
    titleEn: '',
    lines: {
      zh: '且听风吟。',
      en: 'For now, listen to the wind.',
      ko: '잠시 바람의 노래에 귀를 기울이자.',
      ja: 'しばらく、風の歌を聞こう。',
    },
  },
  {
    id: 'shan-he',
    authorZh: '',
    authorEn: '',
    titleZh: '',
    titleEn: '',
    lines: {
      zh: '山河无恙，人间烟火。',
      en: 'The rivers and mountains are well, and kitchens are warm.',
      ko: '산하는 무탈하고, 사람 사는 곳에는 따뜻한 불빛이 있다.',
      ja: '山河はつつがなく、人の世には煙と灯火。',
    },
  },
  {
    id: 'chungking',
    category: 'film',
    year: 1994,
    authorZh: '王家卫',
    authorEn: 'Wong Kar-wai',
    speakerZh: '何志武',
    speakerEn: 'He Zhiwu',
    titleZh: '重庆森林',
    titleEn: 'Chungking Express',
    lines: {
      zh: '我和她最接近的时候，距离只有0.01公分。',
      en: 'At our closest, only 0.01 cm was between us.',
      ko: '우리 가장 가까웠을 때, 거리는 0.01센티미터였다.',
      ja: 'いちばん近づいたとき、距離は0.01センチだった。',
    },
  },
  {
    id: 'mood-love',
    category: 'film',
    year: 2000,
    authorZh: '王家卫',
    authorEn: 'Wong Kar-wai',
    speakerZh: '周慕云',
    speakerEn: 'Chow Mo-wan',
    titleZh: '花样年华',
    titleEn: 'In the Mood for Love',
    lines: {
      zh: '如果有多一张船票，你会不会跟我一起走？',
      en: 'If there were one more ticket, would you leave with me?',
      ko: '표가 한 장 더 있다면, 나랑 같이 떠날래요?',
      ja: '切符がもう一枚あったら、一緒に行ってくれる？',
    },
  },
  {
    id: 'casablanca',
    category: 'film',
    year: 1942,
    authorZh: '迈克尔·柯蒂兹',
    authorEn: 'Michael Curtiz',
    speakerZh: '里克',
    speakerEn: 'Rick',
    titleZh: '卡萨布兰卡',
    titleEn: 'Casablanca',
    lines: {
      zh: '孩子，我看着你呢。',
      en: "Here's looking at you, kid.",
      ko: '당신을 바라보고 있어요, 키드.',
      ja: '君を見ているよ。',
    },
  },
  {
    id: 'wizard',
    category: 'film',
    year: 1939,
    authorZh: '维克多·弗莱明',
    authorEn: 'Victor Fleming',
    speakerZh: '多萝西',
    speakerEn: 'Dorothy',
    titleZh: '绿野仙踪',
    titleEn: 'The Wizard of Oz',
    lines: {
      zh: '没有一个地方比得上家。',
      en: "There's no place like home.",
      ko: '집만큼 좋은 곳은 없어요.',
      ja: '家にまさる場所はない。',
    },
  },
  {
    id: 'amelie-line',
    category: 'film',
    year: 2001,
    authorZh: '让-皮埃尔·热内',
    authorEn: 'Jean-Pierre Jeunet',
    speakerZh: '艾米莉',
    speakerEn: 'Amélie',
    titleZh: '天使艾米莉',
    titleEn: 'Amélie',
    lines: {
      zh: '对做梦的人来说，日子不好过。',
      en: 'Times are hard for dreamers.',
      ko: '꿈꾸는 이에게 시절은 가혹하다.',
      ja: '夢見る者にとって、時代は厳しい。',
      fr: 'Les temps sont durs pour les rêveurs.',
    },
  },
  {
    id: 'force',
    category: 'film',
    year: 1977,
    authorZh: '乔治·卢卡斯',
    authorEn: 'George Lucas',
    speakerZh: '众角色',
    speakerEn: 'the company',
    titleZh: '星球大战',
    titleEn: 'Star Wars',
    lines: {
      zh: '愿原力与你同在。',
      en: 'May the Force be with you.',
      ko: '포스가 함께하기를.',
      ja: 'フォースとともにあらんことを。',
    },
  },
  {
    id: 'teng-moon',
    category: 'lyric',
    year: 1977,
    authorZh: '邓丽君',
    authorEn: 'Teresa Teng',
    titleZh: '月亮代表我的心',
    titleEn: 'The Moon Represents My Heart',
    lines: {
      zh: '你问我爱你有多深，我爱你有几分。',
      en: 'You ask how deep my love is, and how much of it is yours.',
      ko: '사랑이 얼마나 깊은지, 얼마만큼 당신 것인지 묻네요.',
      ja: '愛はどれほど深いか、どれほどあなたのものかと問う。',
    },
  },
  {
    id: 'imagine',
    category: 'lyric',
    year: 1971,
    authorZh: '约翰·列侬',
    authorEn: 'John Lennon',
    titleZh: '想象',
    titleEn: 'Imagine',
    lines: {
      zh: '想象所有的人。',
      en: 'Imagine all the people.',
      ko: '모든 사람들을 상상해 봐.',
      ja: 'すべての人を想像してごらん。',
    },
  },
  {
    id: 'vie-en-rose',
    category: 'lyric',
    year: 1946,
    authorZh: '埃迪特·皮雅芙',
    authorEn: 'Édith Piaf',
    titleZh: '玫瑰人生',
    titleEn: 'La Vie en rose',
    lines: {
      zh: '当他把我拥进怀里。',
      en: 'When he takes me in his arms.',
      ko: '그가 나를 품에 안을 때.',
      ja: '彼が腕の中に抱きしめるとき。',
      fr: 'Quand il me prend dans ses bras.',
    },
  },
  {
    id: 'ue-wo',
    category: 'lyric',
    year: 1961,
    authorZh: '坂本九',
    authorEn: 'Kyu Sakamoto',
    titleZh: '昂首向前走',
    titleEn: 'Sukiyaki',
    lines: {
      zh: '昂首向前走，不让泪掉下来。',
      en: 'I walk looking up, so the tears will not fall.',
      ko: '위를 보고 걸어요, 눈물이 떨어지지 않게.',
      ja: '上を向いて歩こう、涙がこぼれないように。',
    },
  },
  {
    id: 'busan',
    category: 'lyric',
    year: 1976,
    authorZh: '조용필',
    authorEn: 'Cho Yong-pil',
    titleZh: '回到釜山港',
    titleEn: 'Return to Busan Harbor',
    lines: {
      zh: '茶花岛上花开了，春天却已不是从前。',
      en: 'Camellias bloom on the island, but spring is not what it was.',
      ko: '꽃피는 동백섬에 봄이 왔건만.',
      ja: '椿の島に花は咲いたが、春はもう昔の春ではない。',
    },
  },
]

const PUNCT = /[\s，。、！？；：,.!?;:·—…「」『』《》"'“”‘’（）()[\]【】\-]/g

export function normalizePoemKey(text: string): string {
  return text.normalize('NFKC').toLowerCase().replace(PUNCT, '')
}

export function poemById(id: string): Poem | undefined {
  return POEMS.find((poem) => poem.id === id)
}

export function entryCategory(poem: Poem): LibraryCategory {
  return poem.category ?? 'poem'
}

export function formatAttribution(poem: Poem, english: boolean): string {
  const year = poem.year ? String(poem.year) : ''
  if (entryCategory(poem) !== 'poem') {
    if (english) {
      const who = poem.speakerEn || poem.authorEn
      if (!who && !poem.titleEn) return ''
      const title = poem.titleEn ? `${poem.titleEn}${year ? ` (${year})` : ''}` : year
      return who ? `— ${who}, ${title}` : `— ${title}`
    }
    const who = poem.speakerZh || poem.authorZh
    if (!who && !poem.titleZh) return ''
    const title = poem.titleZh ? `《${poem.titleZh}》${year}` : year
    return who ? `——${who}${title}` : `——${title}`
  }
  if (english) {
    if (!poem.authorEn) return ''
    return poem.titleEn ? `— ${poem.authorEn}, ${poem.titleEn}` : `— ${poem.authorEn}`
  }
  if (!poem.authorZh) return ''
  return poem.titleZh ? `——${poem.authorZh}《${poem.titleZh}》` : `——${poem.authorZh}`
}

export function filterLibrary(
  entries: readonly Poem[],
  options: { category?: LibraryCategory | 'all'; lang?: PoemLang | 'all'; query?: string },
): Poem[] {
  const needle = options.query?.trim().toLowerCase() ?? ''
  return entries.filter((poem) => {
    if (options.category && options.category !== 'all' && entryCategory(poem) !== options.category) return false
    if (options.lang && options.lang !== 'all' && !(poem.lines[options.lang] ?? '').trim()) return false
    if (!needle) return true
    const haystack = [
      poem.lines.zh,
      poem.lines.en,
      poem.lines.ko,
      poem.lines.ja,
      poem.lines.fr ?? '',
      poem.authorZh,
      poem.authorEn,
      poem.titleZh,
      poem.titleEn,
      poem.speakerZh ?? '',
      poem.speakerEn ?? '',
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(needle)
  })
}

export interface RawCaption {
  zh: string
  en: string
  ko: string
  ja: string
  fr?: string
  author: string
  title: string
}

export function emptyLines(): Record<PoemLang, string> {
  return { zh: '', en: '', ko: '', ja: '', fr: '' }
}

export interface PoemSuggestion {
  lines: Record<PoemLang, string>
  author: string
  title: string
  poemId: string | null
  corrected: boolean
  attributionCleared: boolean
  verified: boolean
  note: 'library' | 'original'
}

export function linesOfPoem(poem: Poem): Record<PoemLang, string> {
  return {
    zh: poem.lines.zh,
    en: poem.lines.en,
    ko: poem.lines.ko,
    ja: poem.lines.ja,
    fr: poem.lines.fr ?? '',
  }
}

export function resolveSuggestion(raw: RawCaption): PoemSuggestion {
  const lines = {
    zh: raw.zh.trim(),
    en: raw.en.trim(),
    ko: raw.ko.trim(),
    ja: raw.ja.trim(),
    fr: (raw.fr ?? '').trim(),
  }
  const matched = matchPoemLine(lines.zh)
  if (matched) {
    const sameText = textMatches(matched, raw)
    const sameAuthor = attributionMatches(matched, raw.author, raw.title)
    return {
      lines: linesOfPoem(matched),
      author: matched.authorZh,
      title: matched.titleZh,
      poemId: matched.id,
      corrected: !sameText || !sameAuthor,
      attributionCleared: false,
      verified: true,
      note: 'library',
    }
  }

  const known = citedPoem(raw.author, raw.title) || poetInLibrary(raw.author)
  if (known) {
    return {
      lines,
      author: '',
      title: '',
      poemId: null,
      corrected: false,
      attributionCleared: true,
      verified: false,
      note: 'original',
    }
  }

  const author = raw.author.trim()
  const title = raw.title.trim()
  return {
    lines,
    author,
    title,
    poemId: null,
    corrected: false,
    attributionCleared: false,
    verified: !author && !title,
    note: 'original',
  }
}

export function matchPoemLine(zh: string): Poem | null {
  const query = normalizePoemKey(zh)
  if (query.length < 4) return null
  let best: Poem | null = null
  let bestScore = 0
  for (const poem of POEMS) {
    const fields = [poem.lines.zh, ...(poem.also ?? [])]
    for (const field of fields) {
      const score = scoreLine(query, normalizePoemKey(field))
      if (score > bestScore + 1e-9) {
        best = poem
        bestScore = score
      } else if (best && Math.abs(score - bestScore) < 1e-9 && score >= 0.72) {
        const next = Math.abs(normalizePoemKey(poem.lines.zh).length - query.length)
        const prev = Math.abs(normalizePoemKey(best.lines.zh).length - query.length)
        if (next < prev) best = poem
      }
    }
  }
  return bestScore >= 0.72 ? best : null
}

function scoreLine(query: string, line: string): number {
  if (!query || !line) return 0
  if (query === line) return 1
  const shorter = query.length <= line.length ? query : line
  const longer = query.length <= line.length ? line : query
  if (shorter.length >= 4 && longer.includes(shorter)) {
    const ratio = shorter.length / longer.length
    if (ratio >= 0.6) return 0.9
    if (shorter.length >= 6 && ratio >= 0.4) return 0.8
  }
  if (query.length < 6 || line.length < 6) return 0
  const a = bigrams(query)
  const b = bigrams(line)
  let inter = 0
  for (const gram of a) if (b.has(gram)) inter++
  return inter / Math.max(a.size, b.size)
}

function bigrams(text: string): Set<string> {
  const set = new Set<string>()
  for (let i = 0; i < text.length - 1; i++) set.add(text.slice(i, i + 2))
  return set
}

function textMatches(poem: Poem, raw: RawCaption): boolean {
  if (normalizePoemKey(raw.zh) !== normalizePoemKey(poem.lines.zh)) return false
  for (const lang of ['en', 'ko', 'ja', 'fr'] as const) {
    const got = normalizePoemKey(raw[lang] || '')
    const expected = normalizePoemKey(poem.lines[lang] || '')
    if (got && got !== expected) return false
  }
  return true
}

function attributionMatches(poem: Poem, author: string, title: string): boolean {
  const a = normalizePoemKey(author)
  const t = normalizePoemKey(title)
  if (!poem.authorZh) return !a && !t
  const authorOk = includesName(a, poem.authorZh) || includesName(a, poem.authorEn)
  const titleOk = !poem.titleZh || includesName(t, poem.titleZh)
  return authorOk && titleOk
}

function includesName(haystack: string, name: string): boolean {
  const needle = normalizePoemKey(name)
  if (!haystack || !needle) return false
  if (needle.length <= 3 && haystack !== needle) return haystack.includes(needle) && needle.length >= 2
  return haystack.includes(needle) || needle.includes(haystack)
}

function poetInLibrary(author: string): boolean {
  const a = normalizePoemKey(author)
  if (a.length < 2) return false
  return POEMS.some((poem) => includesName(a, poem.authorZh) || includesName(a, poem.authorEn))
}

function citedPoem(author: string, title: string): Poem | null {
  const a = normalizePoemKey(author)
  const t = normalizePoemKey(title)
  if (t.length < 2) return null
  for (const poem of POEMS) {
    if (!poem.titleZh) continue
    const titleHit = includesName(t, poem.titleZh) || includesName(t, poem.titleEn)
    if (!titleHit) continue
    if (!a) return poem
    if (includesName(a, poem.authorZh) || includesName(a, poem.authorEn)) return poem
  }
  return null
}
