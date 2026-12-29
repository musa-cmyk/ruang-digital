'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { rupiah, type PayWay } from '@ruang-digital/business';
import { E_WALLET_NAME } from '@ruang-digital/types';
import { QrisCode } from '@ruang-digital/ui/components/qris-code';
import { CopyNumber } from '@/components/pay/CopyNumber';
import { SaveQris } from '@/components/pay/QrisPay';
import type { Purchase } from '@/lib/purchase';

interface Props { token: string; amount: number; claimed: boolean; method: PayWay | null; qris: NonNullable<Purchase['qris']> | null; wallets: NonNullable<Purchase['wallets']>; bank: NonNullable<Purchase['bank']> | null }

/** One way to pay at a time, so there is only one number on the screen that can be copied wrong. */
export function PayHere({ token, amount, claimed, method, qris, wallets, bank }: Props) {
  const router = useRouter();
  const ways: Array<{ id: PayWay; name: string }> = [...(qris ? [{ id: 'QRIS' as const, name: 'QRIS' }] : []), ...wallets.map((wallet) => ({ id: wallet.provider, name: E_WALLET_NAME[wallet.provider] })), ...(bank ? [{ id: 'BANK' as const, name: 'Bank' }] : [])];
  const [way, setWay] = useState<PayWay | undefined>(method ?? ways[0]?.id);
  const [again, setAgain] = useState(false);
  const [state, setState] = useState<'idle' | 'busy' | string>('idle');
  const [here, setHere] = useState('');
  const wallet = wallets.find((item) => item.provider === way);

  async function claim() {
    setState('busy');
    try {
      const response = await fetch('/api/beli/bayar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, lewat: way }) });
      if (!response.ok) { setState(((await response.json()) as { message?: string }).message ?? 'Belum terkirim. Coba tekan sekali lagi.'); return; }
      setAgain(false); setState('idle'); router.refresh();
    } catch { setState('Koneksi terputus. Coba tekan sekali lagi.'); }
  }
  async function keep() { try { await navigator.clipboard.writeText(window.location.href); setHere('Tersalin'); } catch { setHere('Belum tersalin'); } setTimeout(() => setHere(''), 2500); }

  if (claimed && !again) return (
    <>
      <h2>Sedang kami cocokkan</h2>
      <p>{`Kami mencari ${rupiah(amount)} yang kamu kirim. Begitu ketemu, invoice dan berkasmu muncul di halaman ini.`}</p>
      <button type="button" className="button water button-lime" onClick={keep}><span aria-live="polite">{here || 'Salin tautan halaman ini'}</span></button>
      <button type="button" className="buy-back" onClick={() => setAgain(true)}>Lihat cara bayarnya lagi</button>
    </>
  );
  if (!way) return <p>Hubungi kami untuk cara pembayarannya.</p>;
  return (
    <>
      <div className="invoice-account"><p className="invoice-label">Bayar tepat<strong className="invoice-amount">{rupiah(amount)}</strong></p><CopyNumber value={String(amount)} label="Salin jumlahnya" /></div>
      <p>Angka terakhirnya jangan dibulatkan, supaya uangmu cepat kami temukan.</p>
      <div className="buy-ways" role="group" aria-label="Bayar lewat">{ways.map((item) => <button key={item.id} type="button" aria-pressed={way === item.id} onClick={() => setWay(item.id)}>{item.name}</button>)}</div>
      {way === 'QRIS' && qris && <div className="buy-qris"><QrisCode payload={qris.payload} label="Kode QRIS" /><div><p translate="no">a.n. {qris.name}</p><p>Di HP, simpan dulu, lalu pilih dari galeri di aplikasi bayarmu.</p><SaveQris payload={qris.payload} name={qris.name} /></div></div>}
      {wallet && <div className="invoice-account buy-number"><p translate="no">{E_WALLET_NAME[wallet.provider]}<strong>{wallet.number}</strong>a.n. {wallet.holder_name}</p><CopyNumber value={wallet.number} label={`Salin nomor ${E_WALLET_NAME[wallet.provider]}`} /></div>}
      {way === 'BANK' && bank && <div className="invoice-account buy-number"><p translate="no">{bank.bank_name}<strong>{bank.account_number}</strong>a.n. {bank.account_holder_name}</p><CopyNumber value={bank.account_number} label="Salin nomor rekening" /></div>}
      {state !== 'idle' && state !== 'busy' && <p role="alert" className="invoice-alert">{state}</p>}
      <button type="button" className="button water button-lime" disabled={state === 'busy'} onClick={claim}>{state === 'busy' ? 'Mengirim...' : 'Saya sudah bayar'}</button>
    </>
  );
}
