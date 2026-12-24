import { DefaultLayout } from './default';
import { EpisodesLayout } from './episodes';
import { VideocategoriesLayout } from './videocategories';

export const layouts = {
  default: DefaultLayout,
  episodes: EpisodesLayout,
  videocategories: VideocategoriesLayout,
};

export type LayoutName = 'default' | 'episodes' | 'videocategories';
