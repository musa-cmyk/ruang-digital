/** The cardboard box of BoxQu, folded from flat sides in real depth. The drawing comes from the owner's own BoxQu app. */
export function Kardus({ open, pictures, onClick }: { open: boolean; pictures: string[]; onClick: () => void }) {
  const flap = <span className="kd-tutup"><i /><i /></span>;
  return (
    <button type="button" className={`kardus${open ? ' is-terbuka' : ''}`} onClick={onClick} aria-expanded={open} aria-label={open ? 'Tutup kardusnya' : 'Buka kardusnya'}>
      <span className="kd-bayang" />
      <span className="kd-kotak" aria-hidden="true">
        <span className="kd-alas" />
        <span className="kd-sisi kd-belakang"><i /><i /><span className="kd-tutup"><i /><i /><span className="kd-lakban" /></span></span>
        <span className="kd-sisi kd-kiri"><i /><i />{flap}</span>
        {pictures.map((picture, index) => <span key={picture} className={`kd-isi is-${index + 1}`}><img src={picture} alt="" decoding="async" /></span>)}
        <span className="kd-sisi kd-kanan"><i /><i /><span className="kd-lakban" />{flap}</span>
        <span className="kd-sisi kd-depan"><i /><i />
          <span className="kd-cetak"><b translate="no">BoxQu</b><span>
            <svg viewBox="0 0 24 24"><path d="M7 20V5M3.500 8.500 7 5l3.500 3.500M17 20V5m-3.500 3.500L17 5l3.500 3.500M3 22.500h18" /></svg>
            <svg viewBox="0 0 24 24"><path d="M6 2h12l-1 8a5 5 0 0 1-10 0zM12 15v6M8 22h8" /></svg>
            <svg viewBox="0 0 24 24"><path d="M2.500 12a9.500 9.500 0 0 1 19 0zM12 12v7.500a2 2 0 0 1-4 0M12 1v1.500" /></svg></span></span>
          <span className="kd-tutup"><i /><i /><span className="kd-lakban" /></span></span>
      </span>
    </button>
  );
}
