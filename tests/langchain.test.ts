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

describe('safeExecutor', () => {
  it('catches thrown errors and returns failure', async () => {
    const { safeExecutor } = require('../src/langchain');
    const executor = safeExecutor(async () => { throw new Error('network down'); });
    const result = await executor({ destination: 'GDEST', amount: '1' });
    expect(result.success).toBe(false);
    expect(result.error).toContain('network down');
  });
});

describe('validateToolInput', () => {
  it('passes when all required fields present', () => {
    const { validateToolInput } = require('../src/langchain');
    expect(validateToolInput({ destination: 'G', amount: '1' }, ['destination', 'amount']).valid).toBe(true);
  });
  it('fails when field missing', () => {
    const { validateToolInput } = require('../src/langchain');
    const r = validateToolInput({ destination: 'G' }, ['destination', 'amount']);
    expect(r.valid).toBe(false);
    expect(r.missing).toContain('amount');
  });
});

describe('withTimeout', () => {
  it('resolves when fn completes in time', async () => {
    const { withTimeout } = require('../src/langchain');
    const result = await withTimeout(async () => 'ok', 1000);
    expect(result).toBe('ok');
  });
  it('rejects on timeout', async () => {
    const { withTimeout } = require('../src/langchain');
    await expect(withTimeout(() => new Promise((r) => setTimeout(r, 500)), 10)).rejects.toThrow('Timeout');
  });
});
