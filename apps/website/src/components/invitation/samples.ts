import type { InvitationModel } from '@ruang-digital/business';
import type { Photos } from './InvitationView';

const photo = (name: string) => `/contoh/undangan/contoh-${name}.webp`;
/** Photos for the examples only. Nobody can be recognised in them. */
export const SAMPLE_PHOTOS: Partial<Record<InvitationModel, Photos>> = {
  lengkung: { pair: photo('taman'), venue: photo('lokasi') },
  mawar: { pair: photo('gapura'), one: photo('wanita'), two: photo('pria'), venue: photo('lokasi') },
  ladang: { pair: photo('senja'), one: photo('wanita'), two: photo('pria'), venue: photo('lokasi') },
};
