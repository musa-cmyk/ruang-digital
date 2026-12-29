import type { InvitationModel } from '@ruang-digital/business';
import type { Photos } from './InvitationView';

const photo = (name: string) => `/contoh/undangan/contoh-${name}.webp`;
/** Photos for the examples only. Nobody can be recognised in them. */
export const SAMPLE_PHOTOS: Partial<Record<InvitationModel, Photos>> = {
  jendela: { pair: photo('taman'), venue: photo('lokasi') },
  mawar: { pair: photo('gapura'), one: photo('wanita'), two: photo('pria'), venue: photo('lokasi') },
  angka: { pair: photo('balon'), venue: photo('pesta') },
  selimut: { pair: photo('kaki'), venue: photo('anyaman') },
  ubin: { pair: photo('peci'), venue: photo('masjid') },
  toga: { pair: photo('toga'), venue: photo('aula') },
  pintu: { pair: photo('rumah'), venue: photo('anyaman') },
  album: { pair: photo('wisuda'), one: photo('toga'), venue: photo('aula') },
  kebun: { pair: photo('rumah'), venue: photo('lokasi') },
  kubah: { pair: photo('kubah'), venue: photo('mushaf') },
  krawang: { pair: photo('serambi'), venue: photo('mushaf') },
  ladang: { pair: photo('senja'), one: photo('wanita'), two: photo('pria'), venue: photo('lokasi') },
};
