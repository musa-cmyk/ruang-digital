import type { ReactNode } from 'react';
import { firstEvent, type InvitationData, type InvitationModel, type Look } from '@ruang-digital/business';

/*
 * The five Basic wedding designs, cut from paper. Every sheet is its own picture with its own shadow, drawn for
 * Ruang Digital in FigCraft, so each can move by itself. A scene is listed from the back to the front.
 */
export type PaperModel = Extract<InvitationModel, 'joglo' | 'lampion' | 'kawung' | 'mawar' | 'ladang'>;
export const isPaper = (model: InvitationModel): model is PaperModel => ['joglo', 'lampion', 'kawung', 'mawar', 'ladang'].includes(model);
const PRESS: Record<PaperModel, string> = { joglo: 'Masuk ke joglo', lampion: 'Terbangkan lampionnya', kawung: 'Buka amplopnya', mawar: 'Mekarkan mawarnya', ladang: 'Terbitkan mataharinya' };
const art = (name: string) => `/contoh/undangan/kertas/${name}.webp`;
const Sheet = ({ name, as, flip }: { name: string; as?: string; flip?: boolean }) => <img className={`pk-${as ?? name}${flip ? ' is-balik' : ''}`} src={art(name)} alt="" decoding="async" draggable={false} />;
/** Hills repeat sideways, so they stay the same height on a wide screen. */
const Hill = ({ name, as }: { name: string; as?: string }) => <i className={`pk-${as ?? name} pk-jajar`} style={{ backgroundImage: `url(${art(name)})` }} />;
const Grain = () => <i className="pk-serat" />;

/** Who stands where: each dress has a matching suit. In Joglo a veil goes with Javanese clothes. */
const dressed = (model: PaperModel, look: Look): { one: string; two: string } => (look === 'modern' ? { one: 'wanita-modern', two: 'pria-modern' } : look === 'jawa' ? { one: 'wanita-jawa', two: 'pria-jawa' } : model === 'joglo' ? { one: 'wanita-kebaya', two: 'pria-jawa' } : { one: 'wanita-hijab', two: 'pria-peci' });
const Couple = ({ model, look }: { model: PaperModel; look: Look }) => { const { one, two } = dressed(model, look); return <div className="pk-pasangan"><img src={art(two)} alt="" decoding="async" /><img src={art(one)} alt="" decoding="async" /></div>; };
/** Head and shoulders, for the introduction of each of them. */
export const PaperFace = ({ who, model, look }: { who: 'one' | 'two'; model: PaperModel; look: Look }) => <div className={`inv-face pk-wajah is-${who}`} aria-hidden="true"><img src={art(dressed(model, look)[who])} alt="" loading="lazy" decoding="async" /></div>;

const ROSE = [1, 2, 3, 4, 5];

export function PaperCover({ model, data, names, date, guest, onOpen }: { model: PaperModel; data: InvitationData; names: ReactNode; date: (value: string) => string; guest: string; onOpen: () => void }) {
  const first = firstEvent(data);
  return (
    <>
      <div className="inv-art" aria-hidden="true">
        {model === 'joglo' && <><Sheet name="joglo-kayon" />{[4, 3, 2, 1].map((n) => <Sheet key={n} name={`joglo-lembar-${n}`} as={`lembar is-${n}`} />)}<Sheet name="joglo-bunga" as="pojok" /><Sheet name="joglo-bunga" as="pojok" flip /></>}
        {model === 'lampion' && <><i className="pk-malam" /><Sheet name="lampion-kecil-b" as="kecil is-1" /><Sheet name="lampion-kecil-a" as="kecil is-2" /><Hill name="lampion-bukit-2" as="kaki is-1" /><Sheet name="lampion-kecil-a" as="kecil is-3" /><i className="pk-nyala" /><Sheet name="lampion-besar" /><Hill name="lampion-depan" as="kaki is-2" /></>}
        {model === 'kawung' && <><i className="pk-alas" />{['kiri', 'kanan', 'atas', 'bawah'].map((side) => <i key={side} className={`pk-lipat is-${side}`} />)}<Sheet name="kawung-cincin-3" as="cakram" /></>}
        {model === 'mawar' && <><i className="pk-anggur" /><div className="pk-mekar">{ROSE.map((n) => <Sheet key={n} name={`mawar-${n}`} as={`daun is-${n}`} />)}</div></>}
        {model === 'ladang' && <><i className="pk-pagi" /><Sheet name="ladang-awan" as="awan is-1" /><Sheet name="ladang-surya" /><Hill name="ladang-bukit-1" as="bukit is-1" /><Hill name="ladang-bukit-2" as="bukit is-2" /><Hill name="ladang-bukit-3" as="bukit is-3" /><Hill name="ladang-depan" as="bukit is-4" /></>}
        <Grain />
      </div>
      <div className="inv-words">
        <p>Undangan pernikahan</p>
        {names}
        {first && <p>{date(first.date)}</p>}
        {guest && <p className="inv-guest">Kepada Yth.<strong>{guest}</strong></p>}
        <button type="button" onClick={onOpen}>{PRESS[model]}</button>
      </div>
    </>
  );
}

export function PaperScene({ model, data, photo, couple }: { model: PaperModel; data: InvitationData; photo?: string; couple: string }) {
  const picture = <div className="inv-frame">{photo && <img src={photo} alt={couple} decoding="async" />}</div>;
  if (model === 'mawar') return <div className="inv-scene">{picture}<Sheet name="mawar-sudut" as="sudut is-1" /><Sheet name="mawar-sudut" as="sudut is-2" /><i className="pk-lembar-nama" /><Sheet name="mawar-sudut" as="sudut is-3" /><Sheet name="mawar-sudut" as="sudut is-4" /><Grain /></div>;
  if (model === 'ladang') return (
    <div className="inv-scene">
      <Sheet name="ladang-awan" as="awan is-1" /><Sheet name="ladang-awan" as="awan is-2" />
      <div className="pk-matahari"><Sheet name="ladang-surya" as="sinar" />{photo ? picture : <b aria-hidden="true">{data.nick1.slice(0, 1)}<i>&amp;</i>{data.nick2.slice(0, 1)}</b>}</div>
      <Hill name="ladang-bukit-1" as="bukit is-1" /><Hill name="ladang-bukit-2" as="bukit is-2" /><Hill name="ladang-bukit-3" as="bukit is-3" /><i className="pk-tanah" /><Hill name="ladang-depan" as="bukit is-4" /><Grain />
    </div>
  );
  return (
    <div className="inv-scene" aria-hidden="true">
      {model === 'joglo' && <><Sheet name="joglo-surya" /><Hill name="joglo-gunung" /><i className="pk-tanah" /><Sheet name="joglo-rumah" /><Sheet name="joglo-janur" /><Sheet name="joglo-janur" flip /><Couple model={model} look={data.look} /><Sheet name="joglo-bunga" /><Sheet name="joglo-bunga" flip /></>}
      {model === 'lampion' && <><i className="pk-bintang" /><Sheet name="lampion-bulan" /><Sheet name="lampion-awan" as="awan is-1" /><Sheet name="lampion-awan" as="awan is-2" /><Hill name="lampion-bukit-1" />{[0, 1, 2, 3, 4, 5, 6].map((n) => <Sheet key={n} name={n % 3 ? 'lampion-kecil-a' : 'lampion-kecil-b'} as={`naik is-${n}`} />)}<Hill name="lampion-bukit-2" /><Couple model={model} look={data.look} /><Hill name="lampion-depan" /></>}
      {model === 'kawung' && <>{[1, 2, 3].map((n) => <Sheet key={n} name={`kawung-cincin-${n}`} as={`cincin is-${n}`} />)}</>}
      <Grain />
    </div>
  );
}
