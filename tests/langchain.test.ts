import { createStellarPaymentTool, createBalanceCheckTool } from '../src/langchain';

describe('LangChain adapter', () => {
  it('createStellarPaymentTool returns correct schema', () => {
    const tool = createStellarPaymentTool(async () => ({ success: true, txHash: 'abc' }));
    expect(tool.schema.name).toBe('stellar_send_payment');
    expect(tool.schema.parameters.required).toContain('destination');
    expect(tool.schema.parameters.required).toContain('amount');
  });

  it('call returns success message with txHash', async () => {
    const tool = createStellarPaymentTool(async () => ({ success: true, txHash: 'hash123' }));
    const result = await tool.call({ destination: 'GDEST', amount: '1' });
    expect(result).toContain('hash123');
  });

  it('call returns error message on failure', async () => {
    const tool = createStellarPaymentTool(async () => ({ success: false, error: 'insufficient funds' }));
    const result = await tool.call({ destination: 'GDEST', amount: '999' });
    expect(result).toContain('insufficient funds');
  });

  it('createBalanceCheckTool returns balance string', async () => {
    const tool = createBalanceCheckTool(async () => '42.5000000');
    const result = await tool.call({ publicKey: 'GABC' });
    expect(result).toContain('42.5000000');
  });
});

describe('STELLAR_TOOL_NAMES', () => {
  it('contains expected tool names', () => {
    const { STELLAR_TOOL_NAMES } = require('../src/langchain');
    expect(STELLAR_TOOL_NAMES).toContain('stellar_send_payment');
    expect(STELLAR_TOOL_NAMES).toContain('stellar_get_balance');
  });
});
