import { stellarTools, dispatchToolCall } from '../src/openai';

describe('OpenAI adapter', () => {
  it('exports two tools', () => {
    expect(stellarTools).toHaveLength(2);
    expect(stellarTools[0].type).toBe('function');
  });

  it('stellar_send_payment tool has required fields', () => {
    const tool = stellarTools.find((t) => t.function.name === 'stellar_send_payment')!;
    expect(tool.function.parameters.required).toContain('destination');
    expect(tool.function.parameters.required).toContain('amount');
  });

  it('dispatchToolCall routes to correct handler', async () => {
    const result = await dispatchToolCall('id1', 'stellar_get_balance', { publicKey: 'GABC' }, {
      stellar_get_balance: async () => '10.0 XLM',
    });
    expect(result.content).toBe('10.0 XLM');
    expect(result.tool_call_id).toBe('id1');
  });

  it('dispatchToolCall returns error for unknown function', async () => {
    const result = await dispatchToolCall('id2', 'unknown_fn', {}, {});
    expect(result.content).toContain('Unknown function');
  });

  it('dispatchToolCall catches handler errors', async () => {
    const result = await dispatchToolCall('id3', 'stellar_send_payment', {}, {
      stellar_send_payment: async () => { throw new Error('network error'); },
    });
    expect(result.content).toContain('network error');
  });
});

describe('isStellarTool', () => {
  it('returns true for known tools', () => {
    const { isStellarTool } = require('../src/openai');
    expect(isStellarTool('stellar_send_payment')).toBe(true);
    expect(isStellarTool('stellar_get_balance')).toBe(true);
  });
  it('returns false for unknown tools', () => {
    const { isStellarTool } = require('../src/openai');
    expect(isStellarTool('unknown_tool')).toBe(false);
  });
});
