import { DefaultLayout } from './default';
import { EpisodesLayout } from './episodes';

export const layouts = {
  default: DefaultLayout,
  episodes: EpisodesLayout,
};

export type LayoutName = 'default' | 'episodes';
