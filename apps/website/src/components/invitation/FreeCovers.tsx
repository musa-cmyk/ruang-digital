const art = '/contoh/undangan/jendela-';

/**
 * The window of Jendela, built as a small room: the wall at the back, the photo behind the frame, two shutters
 * on hinges and a branch in front. Drifting and swaying sit on their own layers, so opening never makes them jump.
 */
export function WindowCover({ photo }: { photo?: string }) {
  const leaf = (side: 'kiri' | 'kanan') => <div className={`engsel ${side}`}><div className="daun"><b className="luar" /><b className="dalam" /><b className="tebal" /></div></div>;
  return (
    <div className="inv-art" aria-hidden="true">
      <div className="ruang"><div className="maju">
        <div className="tembok" />
        <img className="bayang" src={`${art}bayang.webp`} alt="" />
        <div className="jendela">
          <div className="lantai-bayang" />
          <div className="kaca">{photo && <img src={photo} alt="" decoding="async" />}</div>
          <img className="kusen" src={`${art}kusen.webp`} alt="" />
          <i className="teduh kiri" /><i className="teduh kanan" />
          {leaf('kiri')}{leaf('kanan')}
        </div>
      </div></div>
      <div className="ranting"><img src={`${art}bugenvil.webp`} alt="" /></div>
      <div className="ranting-depan"><img src={`${art}depan.webp`} alt="" /></div>
    </div>
  );
}

/** Two folded sheets of Benang that meet behind the ribbon. */
export function FoldedCover() {
  return <div className="inv-art" aria-hidden="true"><div className="lipat atas"><b /></div><div className="lipat bawah"><b /></div></div>;
}
