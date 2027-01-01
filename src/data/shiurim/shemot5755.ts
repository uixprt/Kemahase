import { CHAPTERS, IMAGES, POLARITY_AXES, SOURCES } from '../shiurContent';
import { TRANSCRIPT_ENTRIES } from '../transcriptData';
import { SHIUR_SLIDES } from '../slidesData';
import { getSlideBackground } from '../slideBackgrounds';
import { ShiurDefinition } from '../../types';
import { getAudioUrl } from './mediaUrl';

export const SHEMOT_5755_SHIUR: ShiurDefinition = {
  id: 'shemot-5755-kemaase',
  code: '389',
  title: 'שמות תשנ״ה — אמונה, תפילה וצורה · כמעשה ארץ מצרים אשר ישבתם בה לא תעשו',
  shortTitle: 'כמעשה ארץ מצרים אשר ישבתם בה לא תעשו',
  subtitleMeta: 'פרשת אחרי מות ויציאת מצרים',
  heroSummary:
    'עיון יסודי בדברי תורת כהנים ובביאור המהר״ל בספר גבורות השם: מדוע דווקא ישיבתם של ישראל במצרים חידדה את שיא הקלקול שבה, וכיצד נולד כלל ישראל מתוך שלושה קוטבי ניגוד — תפילה, אמונה וצורה מול חומר.',
  heroCaption: 'לוח א׳ — מהדורת עיון ערוכה על פי ההקלטה המקורית',
  heroImage: IMAGES.heroStudy,
  heroImageAlt: 'שולחן לימוד מאבן ירושלמית לצד חלון מקושת עם ספרים עתיקים ודפי לימוד',
  heroFallbackTitle: 'מולדתך ביום הולדת אותך',
  heroFallbackSubtitle: 'מהדורת לימוד מתוך שיעור הגר״מ שפירא זצ״ל',
  durationLabel: '1:10:37',
  durationSeconds: 4237,
  timeRangeLabel: '00:12 – 1:10:37',
  addedAt: '2026-12-30',
  addedDateLabel: '30.12.2026',
  audioUrl: getAudioUrl('shemot-5755-kemaase-eretz-mitzrayim.mp3'),
  audioLabel: '389 שמות תשנ״ה — אמונה, תפילה וצורה · כמעשה ארץ מצרים אשר ישבתם בה',
  themeKey: 'lapis',
  accentSwatch: '#1E3A8A',
  accentLabel: 'כחול עמוק',
  slideFooterLabel: 'כמעשה ארץ מצרים אשר ישבתם בה',
  polaritiesEyebrow: 'עמודי התווך של השיעור',
  polaritiesHeading: 'שלושת קוטבי הניגוד בין מצרים לכלל ישראל',
  polaritiesDescription:
    'מתוך השהות במצרים נבררו שלושה יסודות המגדירים את זהותנו כבני אברהם, יצחק ויעקב לעומת ההיפוך המוחלט שבא לידי ביטוי בארץ מצרים.',
  polaritiesTableCol1: 'היסוד',
  polaritiesTableCol2: 'האב המייסד',
  polaritiesTableCol3: 'כלל ישראל',
  polaritiesTableCol4: 'ארץ מצרים (ההפך)',
  polaritiesTableCol5: 'הופעת הגאולה',
  polaritiesAxisPrefix: 'ביאור יסוד ה',
  heroSummaryAxesLabel: 'קוטבי ניגוד מול ארץ מצרים',
  chaptersHeading: 'מהלך השיעור — שבעה פרקי עיון',
  chaptersDescription:
    'תמצית נאמנה של מהלך השיעור מילה במילה על פי סדר ההקלטה. ניתן לסמן פרקים כנלמדים, להוסיף הערות אישיות או לקפוץ ישירות לכל פסקה בתמליל המלא.',
  taxonomy: {
    chumash: 'שמות',
    parasha: 'שמות · אחרי מות',
    year: 'תשנ״ה',
    seriesLabel: 'שיעור 389',
    topics: ['אמונה', 'תפילה', 'חומר וצורה', 'גלות וגאולה', 'אבות העולם'],
    sources: ['מהר״ל', 'תורת כהנים', 'רש״י', 'הגר״א', 'תלמידי רבינו יונה', 'אונקלוס'],
    tags: ['כמעשה ארץ מצרים', 'למטר השמים', 'גוי מקרב גוי', 'לי יאורי', 'אחד', 'אחרית כראשית'],
  },
  chapters: CHAPTERS,
  polarities: POLARITY_AXES,
  sources: SOURCES,
  transcript: TRANSCRIPT_ENTRIES,
  slides: SHIUR_SLIDES,
  getSlideBackground,
};
