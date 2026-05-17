import { stellarTools, dispatchClaudeToolUse } from '../src/claude';

describe('Claude adapter', () => {
  it('exports two tools with input_schema', () => {
    expect(stellarTools).toHaveLength(2);
    expect(stellarTools[0].input_schema.type).toBe('object');
  });

  it('stellar_send_payment has correct required fields', () => {
    const tool = stellarTools.find((t) => t.name === 'stellar_send_payment')!;
    expect(tool.input_schema.required).toContain('destination');
  });

  it('dispatchClaudeToolUse routes correctly', async () => {
    const result = await dispatchClaudeToolUse('use1', 'stellar_send_payment', { destination: 'GDEST', amount: '1' }, {
      stellar_send_payment: async () => 'sent: txhash123',
    });
    expect(result.type).toBe('tool_result');
    expect(result.content).toContain('txhash123');
  });

  it('dispatchClaudeToolUse handles unknown tool', async () => {
    const result = await dispatchClaudeToolUse('use2', 'bad_tool', {}, {});
    expect(result.content).toContain('Unknown tool');
  });
});

describe('isStellarClaudeTool', () => {
  it('returns true for known tools', () => {
    const { isStellarClaudeTool } = require('../src/claude');
    expect(isStellarClaudeTool('stellar_send_payment')).toBe(true);
  });
  it('returns false for unknown', () => {
    const { isStellarClaudeTool } = require('../src/claude');
    expect(isStellarClaudeTool('bad')).toBe(false);
  });
});
