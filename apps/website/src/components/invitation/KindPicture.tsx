import type { InvitationKind } from '@ruang-digital/business';

/** One line icon for each kind of occasion, on a field of 24 by 24. Cake, baby, cap, book and popper are from Lucide (ISC licence). */
const PICTURES: Record<InvitationKind, React.ReactNode> = {
  nikah: <><circle cx="8.500" cy="15" r="6" /><circle cx="15.500" cy="15" r="6" /><path d="M6.700 3.500h3.600L12 5.700 8.500 9 5 5.700z" /></>,
  'ulang-tahun': <><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8M4 16s.5-1 2-1 2.500 2 4 2 2.500-2 4-2 2.500 2 4 2 2-1 2-1M2 21h20M7 8v3M12 8v3M17 8v3M7 4h.01M12 4h.01M17 4h.01" /></>,
  aqiqah: <path d="M10 16c.5.3 1.200.5 2 .5s1.500-.2 2-.5M15 12h.01M9 12h.01M19.380 6.813A9 9 0 0 1 20.800 10.200a2 2 0 0 1 0 3.600 9 9 0 0 1-17.600 0 2 2 0 0 1 0-3.600A9 9 0 0 1 12 3c2 0 3.500 1.100 3.500 2.500s-.9 2.500-2 2.500c-.8 0-1.500-.4-1.500-1" />,
  khitanan: <path d="M5 7.500c4-2.300 10-2.300 14 0M5 7.500c4 2 10 2 14 0M5 7.500L3.500 17c5 3 12 3 17 0L19 7.500" />,
  wisuda: <path d="M21.420 10.922a1 1 0 0 0-.019-1.838L12.830 5.180a2 2 0 0 0-1.660 0L2.600 9.080a1 1 0 0 0 0 1.832l8.570 3.908a2 2 0 0 0 1.660 0zM22 10v6M6 12.500V16a6 3 0 0 0 12 0v-3.500" />,
  syukuran: <path d="M2 17.500h20M4.500 17.500C5.200 19.800 6.800 21 9 21h6c2.200 0 3.800-1.200 4.500-3.500M6.800 17.500C9.300 13.500 10.500 8.500 10.900 6.200c.3-1.500 1.900-1.500 2.200 0 .4 2.300 1.600 7.300 4.100 11.300M3.600 17.500a2 2 0 0 1 3.900-1M20.400 17.500a2 2 0 0 0-3.900-1M12 2.500V5M12 2.500c1.200-.7 2.200-.7 3.200 0-1 .8-2 .9-3.200.6M12 10.500h.01M10.600 14.300h.01M13.500 13.800h.01" />,
  pengajian: <path d="M12 5v16M20 19a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-4a5 5 0 0 0-4 2 5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" />,
  lainnya: <path d="M10 2.015a3 3 0 0 1 .836 3.216M14.530 8.849c0-.798.370-1.596 1.755-1.596 1.126 0 1.855-.515 1.855-1.684C18.153 2.948 20.600 2 22 2M15 2h.01M21 16h.01M22 11.764a3 3 0 0 0-4.246.247M22 7h.01M3.828 15.828 8.130 20.130M5.460 11.462l7.001 7M6 3h.01M6.591 8.465a1 1 0 0 1 1.585-.249l7.595 7.454a1 1 0 0 1-.341 1.646l-12.134 4.680A1 1 0 0 1 2 20.713L6.540 8.579z" />,
};
export const KindPicture = ({ kind }: { kind: InvitationKind }) => <svg className="kind-picture" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PICTURES[kind]}</svg>;
