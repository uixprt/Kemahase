import heroStudy from '../assets/images/hero_study_scroll_1798663380166.jpg';
import rainStone from '../assets/images/motif_rain_stone_1798663380635.jpg';
import waterParting from '../assets/images/motif_water_parting_1798663381013.jpg';
import egyptDusk from '../assets/images/bg_egypt_dusk_1798669570102.jpg';
import frictionFire from '../assets/images/bg_friction_fire_1798669570222.jpg';
import dawnPrayer from '../assets/images/bg_dawn_prayer_1798669570445.jpg';
import earthClay from '../assets/images/bg_earth_clay_1798669570237.jpg';
import starsNight from '../assets/images/bg_stars_night_1798669571490.jpg';
import goldenSunrise from '../assets/images/bg_golden_sunrise_1798669571436.jpg';

export interface SlideBackground {
  src: string;
  positionClass: string;
  label: string;
  isBright: boolean;
}

const SLIDE_BG_MAP: Record<number, SlideBackground> = {
  1: { src: heroStudy, positionClass: 'object-center', label: 'גוויל וקלף באור לימוד שקט', isBright: false },
  2: { src: egyptDusk, positionClass: 'object-left', label: 'עמק הנילוס לעת דמדומים', isBright: false },
  3: { src: egyptDusk, positionClass: 'object-center', label: 'אופק מצרים בשעת ערב', isBright: false },
  4: { src: earthClay, positionClass: 'object-right', label: 'שביל מדברי אל ארץ כנען', isBright: true },
  5: { src: egyptDusk, positionClass: 'object-[right_bottom]', label: 'מימי היאור בשעת ערב חשוכה', isBright: false },
  6: { src: frictionFire, positionClass: 'object-center', label: 'גחלת חמה פוגשת אבן צוננת', isBright: false },
  7: { src: frictionFire, positionClass: 'object-left', label: 'ניגוד אש וצל בסלע', isBright: false },
  8: { src: frictionFire, positionClass: 'object-top', label: 'אש החיכוך המפרידה בין הפכים', isBright: false },
  9: { src: egyptDusk, positionClass: 'object-[center_35%]', label: 'לידת שני הצדדים באופק הערב', isBright: false },
  10: { src: frictionFire, positionClass: 'object-right', label: 'להבת ההבדלה והפירוד', isBright: false },
  11: { src: earthClay, positionClass: 'object-center', label: 'דרך המדבר ביציאת מצרים', isBright: true },
  12: { src: goldenSunrise, positionClass: 'object-center', label: 'שער אבן נפתח אל האור', isBright: true },
  13: { src: goldenSunrise, positionClass: 'object-left', label: 'אור לידת גוי מקרב גוי', isBright: true },
  14: { src: egyptDusk, positionClass: 'object-top', label: 'אופק שקט של גוף אחד', isBright: false },
  15: { src: heroStudy, positionClass: 'object-top', label: 'אור בית המדרש על שלוש נקודות עיקר', isBright: false },
  16: { src: rainStone, positionClass: 'object-center', label: 'מטר השמים על אבני ירושלים', isBright: false },
  17: { src: rainStone, positionClass: 'object-top', label: 'שמי גשם מעל ארץ ישראל', isBright: false },
  18: { src: dawnPrayer, positionClass: 'object-top', label: 'שמי שחר ועננים מעל הרי יהודה', isBright: true },
  19: { src: rainStone, positionClass: 'object-[left_bottom]', label: 'גשם מעל דרך הטבע', isBright: false },
  20: { src: earthClay, positionClass: 'object-[center_35%]', label: 'עפר מן האדמה ביצירת האדם', isBright: true },
  21: { src: rainStone, positionClass: 'object-right', label: 'מטר היורד למתפלל', isBright: false },
  22: { src: egyptDusk, positionClass: 'object-[center_70%]', label: 'מים שקטים בארץ שאין בה גשם', isBright: false },
  23: { src: dawnPrayer, positionClass: 'object-center', label: 'עולם המצפה לגשם ולתפילה', isBright: true },
  24: { src: egyptDusk, positionClass: 'object-right', label: 'דמדומי היאור בלי תפילה', isBright: false },
  25: { src: dawnPrayer, positionClass: 'object-[center_40%]', label: 'אור בוקר ראשון הבוקע בעננים', isBright: true },
  26: { src: starsNight, positionClass: 'object-left', label: 'לילה ארוך של גלות לפני הזעקה', isBright: false },
  27: { src: goldenSunrise, positionClass: 'object-[center_35%]', label: 'אור זריחה מחבר גאולה לתפילה', isBright: true },
  28: { src: dawnPrayer, positionClass: 'object-right', label: 'אופק שחר של סמיכת גאולה לתפילה', isBright: true },
  29: { src: egyptDusk, positionClass: 'object-[left_bottom]', label: 'גדת היאור באפלולית הערב', isBright: false },
  30: { src: starsNight, positionClass: 'object-top', label: 'רקיע זרוע כוכבים ותלות ברצונו', isBright: false },
  31: { src: egyptDusk, positionClass: 'object-center', label: 'נהר מצרים באמונה בעצמו', isBright: false },
  32: { src: starsNight, positionClass: 'object-center', label: 'לילה שקט של ראשית האמונה', isBright: false },
  33: { src: earthClay, positionClass: 'object-left', label: 'חומר גלם ואדמה לפני עיצוב', isBright: true },
  34: { src: heroStudy, positionClass: 'object-center', label: 'סדר חומר וצורה באור בית המדרש', isBright: false },
  35: { src: waterParting, positionClass: 'object-center', label: 'מרחב מים רבים ללא צורה', isBright: false },
  36: { src: waterParting, positionClass: 'object-[left_bottom]', label: 'מים רבים שאין להם לשון יחיד', isBright: false },
  37: { src: waterParting, positionClass: 'object-right', label: 'רשות הרבים של המים', isBright: false },
  38: { src: earthClay, positionClass: 'object-[center_70%]', label: 'דרך אבן וחומר מדברי', isBright: true },
  39: { src: earthClay, positionClass: 'object-top', label: 'שכבות אדמה וסוד החומר', isBright: true },
  40: { src: waterParting, positionClass: 'object-top', label: 'אור בוקע בתוך מי הים', isBright: false },
  41: { src: heroStudy, positionClass: 'object-left', label: 'אור היחידות והצורה', isBright: false },
  42: { src: dawnPrayer, positionClass: 'object-left', label: 'נתיב הרים שקט בשעת עלות השחר', isBright: true },
  43: { src: goldenSunrise, positionClass: 'object-right', label: 'אור הפונה לכל העולם כולו', isBright: true },
  44: { src: earthClay, positionClass: 'object-right', label: 'סלע גס המתנגד לעיצוב', isBright: true },
  45: { src: earthClay, positionClass: 'object-center', label: 'חומר ביד היוצר', isBright: true },
  46: { src: earthClay, positionClass: 'object-[left_bottom]', label: 'חומר ולבנים ושכבות אבן כבדה', isBright: true },
  47: { src: starsNight, positionClass: 'object-[right_bottom]', label: 'לילה שקט מעל רכסי מדבר יהודה', isBright: false },
  48: { src: starsNight, positionClass: 'object-right', label: 'תהייה באופק הלילה', isBright: false },
  49: { src: frictionFire, positionClass: 'object-[left_bottom]', label: 'פחם וצורה מול חומר', isBright: false },
  50: { src: starsNight, positionClass: 'object-[center_28%]', label: 'כוכבי הרקיע בסוד הצורה', isBright: false },
  51: { src: starsNight, positionClass: 'object-center', label: 'מעלת הצורה ושפלות הנפילה', isBright: false },
  52: { src: dawnPrayer, positionClass: 'object-[left_bottom]', label: 'יציאה מחוץ לעיר להתפלל', isBright: true },
  53: { src: heroStudy, positionClass: 'object-right', label: 'דף וקלף על אברהם יצחק ויעקב', isBright: false },
  54: { src: earthClay, positionClass: 'object-[center_35%]', label: 'אבנים המבקשות לקבל צורה מיעקב', isBright: true },
  55: { src: goldenSunrise, positionClass: 'object-[center_25%]', label: 'קשתות אבן מאוחדות באור אחד', isBright: true },
  56: { src: dawnPrayer, positionClass: 'object-top', label: 'אור אמונה בתחילת הגאולה', isBright: true },
  57: { src: goldenSunrise, positionClass: 'object-left', label: 'יחידותם של ישראל בגוי אחד', isBright: true },
  58: { src: frictionFire, positionClass: 'object-[center_60%]', label: 'כור ההיתוך של מצרים', isBright: false },
  59: { src: dawnPrayer, positionClass: 'object-right', label: 'אופק שחר מתחדש כראשית', isBright: true },
  60: { src: goldenSunrise, positionClass: 'object-center', label: 'אור בוקר מלא על הרי ירושלים', isBright: true },
};

export function getSlideBackground(slideId: number): SlideBackground {
  return SLIDE_BG_MAP[slideId] ?? SLIDE_BG_MAP[1];
}
