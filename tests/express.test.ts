import { paymentGate } from '../src/express';
import type { Request, Response, NextFunction } from 'express';

function mockReq(headers: Record<string, string> = {}): Request {
  return { headers } as unknown as Request;
}

function mockRes() {
  const res = {
    _status: 0,
    _headers: {} as Record<string, string>,
    _body: undefined as unknown,
    status(code: number) { this._status = code; return this; },
    set(k: string, v: string) { this._headers[k] = v; return this; },
    json(body: unknown) { this._body = body; return this; },
  };
  return res;
}

describe('Express paymentGate middleware', () => {
  const opts = {
    amount: '1000000',
    asset: 'XLM',
    destination: 'GDEST',
    verifyProof: async (proof: string) => proof === 'valid-proof',
  };

  it('returns 402 when no proof header', async () => {
    const req = mockReq();
    const res = mockRes();
    const next = jest.fn();
    await paymentGate(opts)(req, res as unknown as Response, next as NextFunction);
    expect(res._status).toBe(402);
    expect(res._headers['X-Payment-Details']).toBeDefined();
    expect(next).not.toHaveBeenCalled();
  });

  it('calls next() with valid proof', async () => {
    const req = mockReq({ 'x-payment-proof': 'valid-proof' });
    const res = mockRes();
    const next = jest.fn();
    await paymentGate(opts)(req, res as unknown as Response, next as NextFunction);
    expect(next).toHaveBeenCalled();
  });

  it('returns 402 with invalid proof', async () => {
    const req = mockReq({ 'x-payment-proof': 'bad-proof' });
    const res = mockRes();
    const next = jest.fn();
    await paymentGate(opts)(req, res as unknown as Response, next as NextFunction);
    expect(res._status).toBe(402);
    expect(next).not.toHaveBeenCalled();
  });

  it('X-Payment-Details header is valid base64 JSON', async () => {
    const req = mockReq();
    const res = mockRes();
    await paymentGate(opts)(req, res as unknown as Response, jest.fn() as NextFunction);
    const decoded = JSON.parse(Buffer.from(res._headers['X-Payment-Details'], 'base64').toString());
    expect(decoded.amount).toBe('1000000');
    expect(decoded.destination).toBe('GDEST');
  });
});

describe('attachPaymentContext', () => {
  it('attaches context to request', async () => {
    const { attachPaymentContext } = require('../src/express');
    const req = { headers: {} } as unknown as import('express').Request & { paymentContext?: Record<string, unknown> };
    const res = {} as import('express').Response;
    const next = jest.fn();
    await attachPaymentContext(async () => ({ agentId: 'abc' }))(req, res, next);
    expect(req.paymentContext).toEqual({ agentId: 'abc' });
    expect(next).toHaveBeenCalled();
  });
});

describe('decodeProof', () => {
  it('decodes base64 JSON proof', () => {
    const { decodeProof } = require('../src/express');
    const proof = { txHash: 'abc', ledger: 1 };
    const encoded = Buffer.from(JSON.stringify(proof)).toString('base64');
    expect(decodeProof(encoded)).toEqual(proof);
  });
});

describe('HTTP_PAYMENT_REQUIRED', () => {
  it('equals 402', () => {
    const { HTTP_PAYMENT_REQUIRED } = require('../src/express');
    expect(HTTP_PAYMENT_REQUIRED).toBe(402);
  });
});

describe('validatePaymentMemo', () => {
  it('accepts undefined memo', () => {
    const { validatePaymentMemo } = require('../src/express');
    expect(validatePaymentMemo(undefined)).toBe(true);
  });
  it('accepts short memo', () => {
    const { validatePaymentMemo } = require('../src/express');
    expect(validatePaymentMemo('hello')).toBe(true);
  });
  it('rejects memo over 28 bytes', () => {
    const { validatePaymentMemo } = require('../src/express');
    expect(validatePaymentMemo('a'.repeat(29))).toBe(false);
  });
});
