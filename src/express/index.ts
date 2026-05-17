/**
 * Express Middleware Adapter
 * x402 payment-gating middleware for Express routes.
 */
import type { Request, Response, NextFunction } from 'express';

export interface PaymentGateOptions {
  /** Required payment amount in stroops */
  amount: string;
  /** Asset identifier, e.g. "XLM" */
  asset: string;
  /** Stellar destination account for payments */
  destination: string;
  /** Verify a payment proof. Return true if valid. */
  verifyProof: (proof: string) => Promise<boolean>;
  /** Optional memo to include in payment details */
  memo?: string;
}

/**
 * Express middleware that enforces x402 payment before allowing access.
 *
 * If the request has a valid `X-Payment-Proof` header, it passes through.
 * Otherwise it returns HTTP 402 with payment details in `X-Payment-Details`.
 *
 * @example
 * app.get('/api/data', paymentGate({ amount: '1000000', asset: 'XLM', destination: 'G...', verifyProof }), handler)
 */
export function paymentGate(options: PaymentGateOptions) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const proofHeader = req.headers['x-payment-proof'] as string | undefined;

    if (proofHeader) {
      const valid = await options.verifyProof(proofHeader);
      if (valid) {
        next();
        return;
      }
      res.status(402).json({ error: 'Invalid payment proof' });
      return;
    }

    const details = {
      amount: options.amount,
      asset: options.asset,
      destination: options.destination,
      memo: options.memo,
    };

    res
      .status(402)
      .set('X-Payment-Details', Buffer.from(JSON.stringify(details)).toString('base64'))
      .json({ error: 'Payment required', details });
  };
}

/**
 * Middleware that attaches payment context to `req` for downstream handlers.
 */
export function attachPaymentContext(
  getContext: (req: Request) => Promise<Record<string, unknown>>
) {
  return async (req: Request & { paymentContext?: Record<string, unknown> }, _res: Response, next: NextFunction): Promise<void> => {
    try {
      req.paymentContext = await getContext(req);
      next();
    } catch (err) {
      next(err);
    }
  };
}

// Future: add rate-limiting middleware per payment destination

/** Decode a base64 payment proof header to JSON. */
export function decodeProof<T = unknown>(proofHeader: string): T {
  return JSON.parse(Buffer.from(proofHeader, 'base64').toString('utf8')) as T;
}

export const HTTP_PAYMENT_REQUIRED = 402;

/** Validate memo length in payment details (max 28 bytes). */
export function validatePaymentMemo(memo: string | undefined): boolean {
  if (!memo) return true;
  return Buffer.byteLength(memo, 'utf8') <= 28;
}
