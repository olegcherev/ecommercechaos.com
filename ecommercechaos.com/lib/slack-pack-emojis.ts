export type EmojiFormat = 'gif' | 'png';

export interface SlackPackEmoji {
  id: string;
  shortcode: string;
  format: EmojiFormat;
  file: string;
  src: string;
}

const GIF_IDS = [
  'ecc-10k',
  'ecc-panic',
  'ecc-four-days',
  'ecc-founder',
  'ecc-my-mom',
  'ecc-finally',
  'ecc-one-star',
  'ecc-smug-stan',
  'ecc-facepalm',
  'ecc-too-many-posts',
] as const;

const PNG_IDS = [
  'ecc-gordon',
  'ecc-dont',
  'ecc-kevin-despair',
  'ecc-boxy-optimising',
  'ecc-boxy-good-news',
  'ecc-algorithm-watching',
  'ecc-logo',
] as const;

function toEmoji(id: string, format: EmojiFormat): SlackPackEmoji {
  const file = `${id}.${format}`;
  return {
    id,
    shortcode: `:${id}:`,
    format,
    file,
    src: `/slack-pack/${format}/${file}`,
  };
}

export const SLACK_PACK_EMOJIS: SlackPackEmoji[] = [
  ...GIF_IDS.map((id) => toEmoji(id, 'gif')),
  ...PNG_IDS.map((id) => toEmoji(id, 'png')),
];

export const SLACK_PACK_ZIP_PATH = '/slack-pack/ecommerce-chaos-slack-pack.zip';

export const SLACK_PACK_COUNTS = {
  total: SLACK_PACK_EMOJIS.length,
  gif: GIF_IDS.length,
  png: PNG_IDS.length,
} as const;
