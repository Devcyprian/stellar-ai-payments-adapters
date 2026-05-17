/**
 * OpenAI Function Calling Adapter
 * Provides Stellar payment functions in OpenAI's function-calling format.
 */

export interface OpenAIFunction {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, { type: string; description: string; enum?: string[] }>;
    required: string[];
  };
}

export interface OpenAITool {
  type: 'function';
  function: OpenAIFunction;
}

/** OpenAI tool definition for sending a Stellar payment. */
export const stellarSendPaymentTool: OpenAITool = {
  type: 'function',
  function: {
    name: 'stellar_send_payment',
    description: 'Send XLM or any Stellar asset to a destination account. Supports memo and custom assets.',
    parameters: {
      type: 'object',
      properties: {
        destination: { type: 'string', description: 'Recipient Stellar public key (G...)' },
        amount: { type: 'string', description: 'Amount as a decimal string, e.g. "2.5"' },
        asset: {
          type: 'string',
          description: 'Asset identifier: "XLM" or "CODE:ISSUER"',
          enum: ['XLM', 'USDC', 'EURC'],
        },
        memo: { type: 'string', description: 'Optional text memo (max 28 bytes)' },
      },
      required: ['destination', 'amount'],
    },
  },
};

/** OpenAI tool definition for checking a Stellar account balance. */
export const stellarGetBalanceTool: OpenAITool = {
  type: 'function',
  function: {
    name: 'stellar_get_balance',
    description: 'Get the XLM balance of a Stellar account.',
    parameters: {
      type: 'object',
      properties: {
        publicKey: { type: 'string', description: 'Stellar public key (G...)' },
      },
      required: ['publicKey'],
    },
  },
};

/** All Stellar tools bundled for easy inclusion in OpenAI API calls. */
export const stellarTools: OpenAITool[] = [
  stellarSendPaymentTool,
  stellarGetBalanceTool,
];

export interface ToolCallResult {
  tool_call_id: string;
  role: 'tool';
  content: string;
}

/**
 * Dispatch an OpenAI tool call to the appropriate handler.
 */
export async function dispatchToolCall(
  toolCallId: string,
  functionName: string,
  args: Record<string, unknown>,
  handlers: {
    stellar_send_payment?: (args: Record<string, unknown>) => Promise<string>;
    stellar_get_balance?: (args: Record<string, unknown>) => Promise<string>;
  }
): Promise<ToolCallResult> {
  const handler = handlers[functionName as keyof typeof handlers];
  if (!handler) {
    return { tool_call_id: toolCallId, role: 'tool', content: `Unknown function: ${functionName}` };
  }
  try {
    const content = await handler(args);
    return { tool_call_id: toolCallId, role: 'tool', content };
  } catch (err) {
    return { tool_call_id: toolCallId, role: 'tool', content: `Error: ${(err as Error).message}` };
  }
}

/** Check if a function name is a known Stellar tool. */
export function isStellarTool(name: string): boolean {
  return stellarTools.some((t) => t.function.name === name);
}

/** Number of available Stellar tools for OpenAI. */
export const STELLAR_TOOL_COUNT = stellarTools.length;
