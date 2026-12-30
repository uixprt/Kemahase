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
  1: {
    src: heroStudy,
    positionClass: 'object-center',
    label: 'גוויל וקלף באור לימוד שקט',
    isBright: false,
  },
  2: {
    src: egyptDusk,
    positionClass: 'object-left',
    label: 'עמק הנילוס לעת דמדומים',
    isBright: false,
  },
  3: {
    src: egyptDusk,
    positionClass: 'object-[right_bottom]',
    label: 'מימי היאור בשעת ערב חשוכה',
    isBright: false,
  },
  4: {
    src: frictionFire,
    positionClass: 'object-center',
    label: 'גחלת חמה פוגשת אבן צוננת',
    isBright: false,
  },
  5: {
    src: frictionFire,
    positionClass: 'object-top',
    label: 'אש החיכוך המפרידה בין הפכים',
    isBright: false,
  },
  6: {
    src: egyptDusk,
    positionClass: 'object-[center_35%]',
    label: 'אופק מצרים בשעת לידת שני הצדדים',
    isBright: false,
  },
  7: {
    src: earthClay,
    positionClass: 'object-right',
    label: 'שביל מדברי שקט בין סלעים',
    isBright: true,
  },
  8: {
    src: goldenSunrise,
    positionClass: 'object-center',
    label: 'שער אבן עתיק נפתח אל האור',
    isBright: true,
  },
  9: {
    src: heroStudy,
    positionClass: 'object-top',
    label: 'אור בית המדרש על שלוש נקודות עיקר',
    isBright: false,
  },
  10: {
    src: rainStone,
    positionClass: 'object-center',
    label: 'מטר השמים על אבני ירושלים',
    isBright: false,
  },
  11: {
    src: dawnPrayer,
    positionClass: 'object-top',
    label: 'שמי שחר ועננים מעל הרי יהודה',
    isBright: true,
  },
  12: {
    src: rainStone,
    positionClass: 'object-[left_bottom]',
    label: 'גשם המגיע מעל דרך הטבע',
    isBright: false,
  },
  13: {
    src: egyptDusk,
    positionClass: 'object-[center_70%]',
    label: 'מים שקטים בארץ שאין בה גשם',
    isBright: false,
  },
  14: {
    src: dawnPrayer,
    positionClass: 'object-[center_40%]',
    label: 'אור בוקר ראשון הבוקע מבעד לעננים',
    isBright: true,
  },
  15: {
    src: goldenSunrise,
    positionClass: 'object-[center_35%]',
    label: 'אור זריחה מחבר בין גאולה לתפילה',
    isBright: true,
  },
  16: {
    src: egyptDusk,
    positionClass: 'object-[left_bottom]',
    label: 'גדת היאור באפלולית הערב',
    isBright: false,
  },
  17: {
    src: starsNight,
    positionClass: 'object-top',
    label: 'רקיע זרוע כוכבים מעל המדבר',
    isBright: false,
  },
  18: {
    src: earthClay,
    positionClass: 'object-left',
    label: 'חומר גלם ואדמה לפני עיצוב הצורה',
    isBright: true,
  },
  19: {
    src: waterParting,
    positionClass: 'object-center',
    label: 'מרחב מים רבים ללא יחידות',
    isBright: false,
  },
  20: {
    src: earthClay,
    positionClass: 'object-[center_70%]',
    label: 'דרך אבן וחומר מדברי',
    isBright: true,
  },
  21: {
    src: waterParting,
    positionClass: 'object-top',
    label: 'אור בוקע בתוך מי הים',
    isBright: false,
  },
  22: {
    src: dawnPrayer,
    positionClass: 'object-left',
    label: 'נתיב הרים שקט בשעת עלות השחר',
    isBright: true,
  },
  23: {
    src: earthClay,
    positionClass: 'object-[left_bottom]',
    label: 'חומר ולבנים ושכבות אבן כבדה',
    isBright: true,
  },
  24: {
    src: starsNight,
    positionClass: 'object-[right_bottom]',
    label: 'לילה שקט מעל רכסי מדבר יהודה',
    isBright: false,
  },
  25: {
    src: starsNight,
    positionClass: 'object-[center_28%]',
    label: 'כוכבי הרקיע בסוד הצורה',
    isBright: false,
  },
  26: {
    src: heroStudy,
    positionClass: 'object-right',
    label: 'דף וקלף עתיקים בעומק המחשבה',
    isBright: false,
  },
  27: {
    src: goldenSunrise,
    positionClass: 'object-[center_25%]',
    label: 'קשתות אבן מאוחדות באור אחד',
    isBright: true,
  },
  28: {
    src: frictionFire,
    positionClass: 'object-[center_60%]',
    label: 'כור ההיתוך של מצרים בתחילת הגאולה',
    isBright: false,
  },
  29: {
    src: dawnPrayer,
    positionClass: 'object-right',
    label: 'אופק שחר מתחדש כראשית',
    isBright: true,
  },
  30: {
    src: goldenSunrise,
    positionClass: 'object-center',
    label: 'אור בוקר מלא על הרי ירושלים',
    isBright: true,
  },
};

export function getSlideBackground(slideId: number): SlideBackground {
  return SLIDE_BG_MAP[slideId] ?? SLIDE_BG_MAP[1];
}
