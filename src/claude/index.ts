/**
 * Claude Tool Use Adapter
 * Provides Stellar payment tools in Anthropic Claude's tool_use format.
 */

export interface ClaudeToolInputSchema {
  type: 'object';
  properties: Record<string, { type: string; description: string }>;
  required: string[];
}

export interface ClaudeTool {
  name: string;
  description: string;
  input_schema: ClaudeToolInputSchema;
}

/** Claude tool definition for sending a Stellar payment. */
export const stellarSendPaymentTool: ClaudeTool = {
  name: 'stellar_send_payment',
  description: 'Send XLM or any Stellar asset to a destination account. Supports memo and custom assets.',
  input_schema: {
    type: 'object',
    properties: {
      destination: { type: 'string', description: 'Recipient Stellar public key (starts with G)' },
      amount: { type: 'string', description: 'Amount as decimal string, e.g. "1.5"' },
      asset: { type: 'string', description: '"XLM" or "CODE:ISSUER" for other assets' },
      memo: { type: 'string', description: 'Optional text memo' },
    },
    required: ['destination', 'amount'],
  },
};

/** Claude tool definition for checking a Stellar account balance. */
export const stellarGetBalanceTool: ClaudeTool = {
  name: 'stellar_get_balance',
  description: 'Get the XLM balance of a Stellar account.',
  input_schema: {
    type: 'object',
    properties: {
      publicKey: { type: 'string', description: 'Stellar public key (starts with G)' },
    },
    required: ['publicKey'],
  },
};

/** All Stellar tools for Claude. */
export const stellarTools: ClaudeTool[] = [
  stellarSendPaymentTool,
  stellarGetBalanceTool,
];

export interface ClaudeToolResult {
  type: 'tool_result';
  tool_use_id: string;
  content: string;
}

/**
 * Dispatch a Claude tool_use block to the appropriate handler.
 */
export async function dispatchClaudeToolUse(
  toolUseId: string,
  toolName: string,
  input: Record<string, unknown>,
  handlers: {
    stellar_send_payment?: (input: Record<string, unknown>) => Promise<string>;
    stellar_get_balance?: (input: Record<string, unknown>) => Promise<string>;
  }
): Promise<ClaudeToolResult> {
  const handler = handlers[toolName as keyof typeof handlers];
  if (!handler) {
    return { type: 'tool_result', tool_use_id: toolUseId, content: `Unknown tool: ${toolName}` };
  }
  try {
    const content = await handler(input);
    return { type: 'tool_result', tool_use_id: toolUseId, content };
  } catch (err) {
    return { type: 'tool_result', tool_use_id: toolUseId, content: `Error: ${(err as Error).message}` };
  }
}

/** Check if a tool name is a known Stellar Claude tool. */
export function isStellarClaudeTool(name: string): boolean {
  return stellarTools.some((t) => t.name === name);
}

/** Number of available Stellar tools for Claude. */
export const STELLAR_CLAUDE_TOOL_COUNT = stellarTools.length;
