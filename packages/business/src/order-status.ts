/** What a client reads about a project. The owner's own labels and reasons stay in the control app. */
export const CLIENT_STATUS: Record<string, { label: string; text: string }> = {
  PLANNED: { label: 'Masuk jadwal', text: 'Pekerjaannya sudah dijadwalkan dan segera dimulai.' },
  IN_PROGRESS: { label: 'Sedang dikerjakan', text: 'Kami sedang mengerjakan pesananmu.' },
  WAITING_CLIENT: { label: 'Menunggu kabar darimu', text: 'Ada yang kami butuhkan darimu supaya bisa lanjut.' },
  BLOCKED: { label: 'Tertahan sebentar', text: 'Ada kendala yang sedang kami bereskan.' },
  REVIEW: { label: 'Silakan dicek', text: 'Hasilnya siap kamu periksa.' },
  REVISION: { label: 'Sedang direvisi', text: 'Kami sedang mengubah bagian yang kamu minta.' },
  READY_TO_DEPLOY: { label: 'Siap tayang', text: 'Pekerjaannya selesai dan siap dipasang.' },
  DEPLOYED: { label: 'Sudah tayang', text: 'Hasilnya sudah bisa dibuka.' },
  HANDOVER: { label: 'Serah terima', text: 'Kami sedang menyerahkan semua berkas dan aksesnya.' },
  COMPLETED: { label: 'Selesai', text: 'Pesananmu sudah selesai. Terima kasih sudah percaya.' },
  ON_HOLD: { label: 'Ditunda', text: 'Pekerjaannya dihentikan sementara.' },
  CANCELLED: { label: 'Dibatalkan', text: 'Pesanan ini tidak dilanjutkan.' },
};
