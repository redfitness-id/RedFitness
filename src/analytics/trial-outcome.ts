import type { FormOutcome } from './events';

export function classifyTrialOutcome(data: unknown, error: unknown): FormOutcome {
  if (error != null) return 'request_failed';
  if (typeof data === 'object' && data !== null && 'success' in data && data.success === true) {
    return 'success';
  }
  return 'unexpected_response';
}

export const unconfirmedTrialMessages = {
  request_failed: 'Terjadi kendala saat mengirim pengajuan. Hubungi klub untuk mengecek status sebelum mengirim ulang.',
  unexpected_response: 'Status pengajuan belum terkonfirmasi. Hubungi klub sebelum mengirim ulang.',
};
