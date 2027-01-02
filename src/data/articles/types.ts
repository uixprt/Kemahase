export interface ArticleParagraph {
  /** Start timestamp in the recording (MM:SS or H:MM:SS) — screen-only, stripped in print/PDF */
  time: string;
  /** Full vocalized (niqqud) Stage 1 Editorial Transcript text. Supports **bold** rhetorical emphasis. */
  text: string;
}

export interface ArticleSection {
  id: string;
  number: string;
  /** Stage 2 heading drawn directly from the Rav's own words */
  title: string;
  paragraphs: ArticleParagraph[];
  /** Optional verbatim quote extracted directly from this section's body text */
  pullQuote?: string;
  /** Optional brief takeaway reflecting the Rav's words without adding external commentary */
  takeaway?: string;
}

export interface ShiurArticle {
  shiurId: string;
  code?: string;
  title: string;
  subtitle: string;
  speaker: string;
  occasion?: string;
  sections: ArticleSection[];
}
