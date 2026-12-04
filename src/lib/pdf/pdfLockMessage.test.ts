import { describe, expect, it } from 'vitest';
import { PASSWORD_PROTECTED_PDF_ERROR } from './loadPdf';
import { OWNER_LOCKED_PDF_ERROR, resolvePdfErrorMessage } from './pdfLockMessage';

describe('resolvePdfErrorMessage', () => {
  const dummyBlob = new Blob([new Uint8Array([1, 2, 3])], { type: 'application/pdf' });

  it('distinguishes owner-locked PDFs (open without password) from user-password PDFs', async () => {
    const err = new Error(PASSWORD_PROTECTED_PDF_ERROR);

    const ownerMsg = await resolvePdfErrorMessage(err, dummyBlob, 'fallback', async () => true);
    expect(ownerMsg).toBe(OWNER_LOCKED_PDF_ERROR);

    const userMsg = await resolvePdfErrorMessage(err, dummyBlob, 'fallback', async () => false);
    expect(userMsg).toBe(PASSWORD_PROTECTED_PDF_ERROR);
  });

  it('passes through non-encryption errors without calling the opener check', async () => {
    let called = false;
    const msg = await resolvePdfErrorMessage(
      new Error('Something else failed'),
      dummyBlob,
      'fallback',
      async () => {
        called = true;
        return true;
      }
    );
    expect(called).toBe(false);
    expect(msg).toBe('Something else failed');
  });
});
