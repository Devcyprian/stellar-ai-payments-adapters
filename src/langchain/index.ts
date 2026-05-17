/**
 * LangChain Adapter
 * Exposes Stellar payment capabilities as LangChain tools.
 */

export interface LangChainToolSchema {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, { type: string; description: string }>;
    required: string[];
  };
}

export interface PaymentToolInput {
  destination: string;
  amount: string;
  asset?: string;
  memo?: string;
}

export interface PaymentToolResult {
  success: boolean;
  txHash?: string;
  error?: string;
}

export type PaymentExecutor = (input: PaymentToolInput) => Promise<PaymentToolResult>;

/**
 * Returns a LangChain-compatible tool definition for sending Stellar payments.
 * Pass your own `executor` to handle the actual transaction signing/submission.
 */
export function createStellarPaymentTool(executor: PaymentExecutor) {
  const schema: LangChainToolSchema = {
    name: 'stellar_send_payment',
    description: 'Send a payment on the Stellar network to a destination account.',
    parameters: {
      type: 'object',
      properties: {
        destination: { type: 'string', description: 'Stellar public key of the recipient' },
        amount: { type: 'string', description: 'Amount to send (e.g. "1.5")' },
        asset: { type: 'string', description: 'Asset code, e.g. "XLM" or "USDC:GISSUER"' },
        memo: { type: 'string', description: 'Optional memo text' },
      },
      required: ['destination', 'amount'],
    },
  };

  return {
    schema,
    async call(input: PaymentToolInput): Promise<string> {
      const result = await executor(input);
      if (!result.success) return `Payment failed: ${result.error}`;
      return `Payment sent. txHash: ${result.txHash}`;
    },
  };
}

/**
 * Returns a LangChain-compatible tool for checking an account balance.
 */
export function createBalanceCheckTool(
  getBalance: (publicKey: string) => Promise<string>
) {
  const schema: LangChainToolSchema = {
    name: 'stellar_get_balance',
    description: 'Get the XLM balance of a Stellar account.',
    parameters: {
      type: 'object',
      properties: {
        publicKey: { type: 'string', description: 'Stellar public key' },
      },
      required: ['publicKey'],
    },
  };

  return {
    schema,
    async call(input: { publicKey: string }): Promise<string> {
      const balance = await getBalance(input.publicKey);
      return `Balance: ${balance} XLM`;
    },
  };
}

/** All Stellar tool names for LangChain. */
export const STELLAR_TOOL_NAMES = ['stellar_send_payment', 'stellar_get_balance'] as const;

/** Wrap a payment executor with error handling that returns a string. */
export function safeExecutor(executor: PaymentExecutor): PaymentExecutor {
  return async (input) => {
    try {
      return await executor(input);
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  };
}

/** Validate that a tool input has required fields. */
export function validateToolInput(
  input: Record<string, unknown>,
  required: string[]
): { valid: boolean; missing: string[] } {
  const missing = required.filter((k) => !(k in input));
  return { valid: missing.length === 0, missing };
}

/** Create a tool that times out after a given number of milliseconds. */
export function withTimeout<T>(fn: () => Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    fn(),
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms)),
  ]);
}
