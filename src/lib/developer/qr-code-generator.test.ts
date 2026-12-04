import { describe, expect, it } from 'vitest';
import {
  buildContactQrPayload,
  buildUpiQrPayload,
  buildWifiQrPayload,
  evaluateQrContrast,
} from './qr-code-generator';

describe('qr-code-generator helpers', () => {
  it('builds Wi-Fi payloads with backslash escaping', () => {
    expect(
      buildWifiQrPayload({
        ssid: 'My;Net',
        password: 'p"ss:1',
        security: 'WPA',
        hidden: false,
      })
    ).toBe('WIFI:T:WPA;S:My\\;Net;P:p\\"ss\\:1;H:false;;');

    expect(
      buildWifiQrPayload({
        ssid: 'Guest',
        password: 'ignored',
        security: 'nopass',
        hidden: true,
      })
    ).toBe('WIFI:T:nopass;S:Guest;H:true;;');

    expect(() =>
      buildWifiQrPayload({
        ssid: '   ',
        password: '',
        security: 'WPA',
        hidden: false,
      })
    ).toThrow();
  });

  it('builds vCard 3.0 contact payloads, omitting empty lines and escaping punctuation', () => {
    const vcard = buildContactQrPayload({
      firstName: 'Asha',
      lastName: 'Rao;Patel',
      phone: '+91-99999',
      email: '',
      organization: 'Acme, Co\nLine2',
    });
    expect(vcard).toBe(
      [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'N:Rao\\;Patel;Asha;;;',
        'FN:Asha Rao\\;Patel',
        'TEL;TYPE=CELL:+91-99999',
        'ORG:Acme\\, Co\\nLine2',
        'END:VCARD',
      ].join('\n')
    );

    expect(() =>
      buildContactQrPayload({
        firstName: '',
        lastName: '',
        phone: '',
        email: '',
        organization: '',
      })
    ).toThrow();
  });

  it('validates and builds UPI payment URIs', () => {
    expect(
      buildUpiQrPayload({
        upiId: 'asha@okaxis',
        payeeName: 'Asha Shop',
        amount: '150',
        note: '',
      })
    ).toBe('upi://pay?pa=asha%40okaxis&pn=Asha%20Shop&am=150.00&cu=INR');

    expect(
      buildUpiQrPayload({
        upiId: 'ravi.1@sbi',
        payeeName: 'Ravi',
        amount: '',
        note: 'Order #5',
      })
    ).toBe('upi://pay?pa=ravi.1%40sbi&pn=Ravi&cu=INR&tn=Order%20%235');

    expect(() =>
      buildUpiQrPayload({
        upiId: 'not-a-upi',
        payeeName: 'Test',
        amount: '',
        note: '',
      })
    ).toThrow(/UPI/);
    expect(() =>
      buildUpiQrPayload({
        upiId: 'asha@okaxis',
        payeeName: 'Asha',
        amount: '-10',
        note: '',
      })
    ).toThrow();
  });

  it('flags low contrast (<4:1) and light-foreground inverted QR schemes', () => {
    expect(evaluateQrContrast('#000000', '#ffffff').unreliable).toBe(false);
    expect(evaluateQrContrast('#999999', '#ffffff').unreliable).toBe(true);
    expect(evaluateQrContrast('#ffffff', '#000000').unreliable).toBe(true);
  });
});
