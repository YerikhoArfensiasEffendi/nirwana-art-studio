export interface SilkJourneyChapter {
  readonly id: string;
  readonly bendNumber: string; // "01" .. "08"
  readonly yearLabel: string; // "2016", "2022–2023", etc.
  readonly shortYear: string; // "2016", "22–23"
  readonly scope: "Provinsi" | "Nasional" | "Internasional" | "Provinsi & Nasional";
  readonly title: string;
  readonly storyLead: string;
  readonly locationTag: string;
  readonly isClimax?: boolean;
  readonly items: readonly string[];
}

interface ChapterBlueprint {
  readonly id: string;
  readonly years: readonly number[];
  readonly yearLabel: string;
  readonly shortYear: string;
  readonly scope: SilkJourneyChapter["scope"];
  readonly title: string;
  readonly storyLead: string;
  readonly locationTag: string;
  readonly isClimax?: boolean;
}

const CHAPTER_BLUEPRINTS: readonly ChapterBlueprint[] = [
  {
    id: "liku-2016",
    years: [2016],
    yearLabel: "2016",
    shortYear: "2016",
    scope: "Nasional",
    title: "Helai Pertama di Panggung Nusantara",
    storyLead:
      "Dari gerak permainan rakyat Jawa Tengah hingga menapakkan langkah ke panggung nasional di tanah Melayu, benang perjalanan seni mulai terpintal.",
    locationTag: "Surakarta & Siak, Riau"
  },
  {
    id: "liku-2017",
    years: [2017],
    yearLabel: "2017",
    shortYear: "2017",
    scope: "Provinsi",
    title: "Menenun Akar Tradisi & Daya Cipta",
    storyLead:
      "Ilmu panggung kembali dibagikan ke ruang pelatihan daerah, mempertemukan kekayaan tari tradisional dengan nafas kontemporer.",
    locationTag: "Batang & Jawa Tengah"
  },
  {
    id: "liku-2018",
    years: [2018],
    yearLabel: "2018",
    shortYear: "2018",
    scope: "Nasional",
    title: "Menyala di Anjungan Jawa Tengah TMII",
    storyLead:
      "Liku ketiga membawa geraknya ke Ibu Kota, mengantarkan karya tari kreasi Wonosobo meraih tahta terbaik di Anjungan Jawa Tengah.",
    locationTag: "TMII Jakarta"
  },
  {
    id: "liku-2019",
    years: [2019],
    yearLabel: "2019",
    shortYear: "2019",
    scope: "Nasional",
    title: "Mengukir Ikon Wonosobo & Kolosal Sindoro-Sumbing",
    storyLead:
      "Tahun paling ramai dalam tenunan karya: dari Pesona Carica, panggung kolosal Topeng Lengger, hingga mendampingi tunas tari di pentas FLS2N nasional.",
    locationTag: "Wonosobo • Surakarta • Tangerang"
  },
  {
    id: "liku-2020",
    years: [2020],
    yearLabel: "2020",
    shortYear: "2020",
    scope: "Provinsi",
    title: "Irama Syariah di Tengah Masa Uji",
    storyLead:
      "Ketika banyak panggung sunyi, garapan tari daerah bernuansa Islami tetap menyala dan memetik juara pertama tingkat Provinsi Jawa Tengah.",
    locationTag: "Semarang, Jawa Tengah"
  },
  {
    id: "liku-2021",
    years: [2021],
    yearLabel: "2021",
    shortYear: "2021",
    scope: "Internasional",
    title: "Emas Nusantara di Panggung Eropa",
    storyLead:
      "Puncak keemasan benang sutra: Tari Krenteg melintasi samudra mewakili Indonesia dan menyabet Gold Medal Grand Eurofest 2021 di Cekoslovakia.",
    locationTag: "Nasional & Cekoslovakia (EAFF)",
    isClimax: true
  },
  {
    id: "liku-2022-2023",
    years: [2022, 2023],
    yearLabel: "2022–2023",
    shortYear: "22–23",
    scope: "Provinsi & Nasional",
    title: "Duta Seni & Tahta Ramayana Purawisata",
    storyLead:
      "Beranjak dari ruang diskusi seni Surakarta menuju panggung terbuka Ramayana Yogyakarta hingga mengantar Duta Seni Wonosobo menjadi Penyaji Terbaik.",
    locationTag: "Surakarta • Yogyakarta • Jawa Tengah"
  },
  {
    id: "liku-2024-2025",
    years: [2024, 2025],
    yearLabel: "2024–2025",
    shortYear: "24–25",
    scope: "Nasional",
    title: "Digitalisasi Seni & Sertifikasi Penata Tari",
    storyLead:
      "Menyongsong era digital dengan bekal kompetensi instruktur BBPPMPV Yogyakarta berpredikat Sangat Memuaskan, menyiapkan lahirnya Nirwana Art Studio.",
    locationTag: "Wonosobo & Yogyakarta"
  }
];

function extractCredentialYear(text: string): number | null {
  const matches = text.match(/\b(20\d{2})\b/g);
  if (!matches || matches.length === 0) return null;
  // Prefer the last explicit year mentioned in the sentence (e.g., date parenthetical)
  const last = Number(matches[matches.length - 1]);
  return Number.isFinite(last) ? last : null;
}

export function buildSilkJourneyChapters(
  credentials: readonly string[]
): readonly SilkJourneyChapter[] {
  const buckets = new Map<string, string[]>();
  for (const bp of CHAPTER_BLUEPRINTS) {
    buckets.set(bp.id, []);
  }
  const extraItems: string[] = [];

  for (const cred of credentials) {
    const year = extractCredentialYear(cred);
    const matched = year
      ? CHAPTER_BLUEPRINTS.find((bp) => bp.years.includes(year))
      : undefined;
    if (matched) {
      buckets.get(matched.id)?.push(cred);
    } else {
      extraItems.push(cred);
    }
  }

  const chapters: SilkJourneyChapter[] = CHAPTER_BLUEPRINTS.map((bp, idx) => ({
    id: bp.id,
    bendNumber: String(idx + 1).padStart(2, "0"),
    yearLabel: bp.yearLabel,
    shortYear: bp.shortYear,
    scope: bp.scope,
    title: bp.title,
    storyLead: bp.storyLead,
    locationTag: bp.locationTag,
    isClimax: bp.isClimax,
    items: buckets.get(bp.id) ?? []
  })).filter((c) => c.items.length > 0);

  if (extraItems.length > 0) {
    chapters.push({
      id: "liku-lainnya",
      bendNumber: String(chapters.length + 1).padStart(2, "0"),
      yearLabel: "Lanjutan",
      shortYear: "Lain",
      scope: "Nasional",
      title: "Babak Baru Kiprah Seni & Budaya",
      storyLead: "Langkah lanjutan yang terus memperkaya rekam jejak seni pertunjukan sanggar.",
      locationTag: "Wonosobo & Nusantara",
      items: extraItems
    });
  }

  return chapters;
}

/** First 6.5% of the 3D scroll track draws the silk needle smoothly in from the empty left edge. */
export const SILK_ENTRY_FRACTION = 0.065;

/**
 * C2-continuous periodic dwell warp that smoothly slows scroll progression near every milestone
 * stop (derivative = 1 - dwellStrength at each stop, 1 + dwellStrength between stops) while
 * preserving exact fixed points at every stop index and strict monotonicity (0 < dwellStrength < 1).
 */
export function warpProgressWithMilestoneDwell(
  linearProgress: number,
  totalStops: number,
  dwellStrength = 0.72
): number {
  const clamped = Math.min(1, Math.max(0, linearProgress));
  if (totalStops <= 1) return clamped;
  const safeStrength = Math.min(0.88, Math.max(0, dwellStrength));
  const segments = totalStops - 1;
  const u = clamped * segments;
  const warpedU = u - (safeStrength / (2 * Math.PI)) * Math.sin(2 * Math.PI * u);
  return Math.min(1, Math.max(0, warpedU / segments));
}

export interface SilkJourneyScrollSample {
  /** 0 at scroll start (empty edge off-screen) -> 1 once silk needle reaches Pos 01. */
  readonly entryProgress: number;
  /** Continuous milestone coordinate 0..(totalStops - 1) with smooth slow-down dwell at every stop. */
  readonly stopFloat: number;
  /** Active integer milestone index 0..(totalStops - 1). */
  readonly activeStopIndex: number;
}

export function mapScrollToSilkJourney(
  rawProgress: number,
  totalStops: number,
  dwellStrength = 0.72
): SilkJourneyScrollSample {
  const p = Math.min(1, Math.max(0, rawProgress));
  if (totalStops <= 1) {
    return { entryProgress: p > 0 ? 1 : 0, stopFloat: 0, activeStopIndex: 0 };
  }

  if (p <= SILK_ENTRY_FRACTION) {
    const t = p / SILK_ENTRY_FRACTION;
    // Smooth quadratic ease-out so the needle glides in gently from off-screen
    const entryProgress = 1 - (1 - t) * (1 - t);
    return { entryProgress, stopFloat: 0, activeStopIndex: 0 };
  }

  const journeyLinear = (p - SILK_ENTRY_FRACTION) / (1 - SILK_ENTRY_FRACTION);
  const warped = warpProgressWithMilestoneDwell(journeyLinear, totalStops, dwellStrength);
  const stopFloat = warped * (totalStops - 1);
  const activeStopIndex = Math.min(totalStops - 1, Math.max(0, Math.round(stopFloat)));
  return { entryProgress: 1, stopFloat, activeStopIndex };
}

export function getScrollProgressForStop(stopIndex: number, totalStops: number): number {
  if (totalStops <= 1) return SILK_ENTRY_FRACTION;
  const clamped = Math.min(totalStops - 1, Math.max(0, stopIndex));
  return SILK_ENTRY_FRACTION + (1 - SILK_ENTRY_FRACTION) * (clamped / (totalStops - 1));
}
