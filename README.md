![CI](https://github.com/Devcyprian/stellar-ai-payments-adapters/actions/workflows/ci.yml/badge.svg)

# @stellar-ai-payments/adapters

Adapters for LangChain, OpenAI function calling, Claude tool use, and Express middleware.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│              AI Framework / App                         │
├──────────────┬──────────────┬──────────┬────────────────┤
│  LangChain   │    OpenAI    │  Claude  │   Express      │
│  Tools       │  Functions   │ Tool Use │  Middleware    │
├──────────────┴──────────────┴──────────┴────────────────┤
│           @stellar-ai-payments/sdk                      │
└─────────────────────────────────────────────────────────┘
```

## File Tree

```
src/
  langchain/   LangChain tool definitions
  openai/      OpenAI function-calling tools + dispatcher
  claude/      Claude tool_use definitions + dispatcher
  express/     paymentGate middleware (x402)
tests/         Jest test suite for each adapter
```

## Setup

```bash
npm install @stellar-ai-payments/adapters
```

## Usage

### OpenAI
```typescript
import { stellarTools, dispatchToolCall } from '@stellar-ai-payments/adapters';

const response = await openai.chat.completions.create({
  model: 'gpt-4o',
  tools: stellarTools,
  messages,
});
```

### Claude
```typescript
import { stellarTools, dispatchClaudeToolUse } from '@stellar-ai-payments/adapters';

const response = await anthropic.messages.create({
  model: 'claude-3-5-sonnet-20241022',
  tools: stellarTools,
  messages,
});
```

### Express
```typescript
import { paymentGate } from '@stellar-ai-payments/adapters';

app.get('/api/premium', paymentGate({
  amount: '1000000',
  asset: 'XLM',
  destination: 'G...',
  verifyProof: async (proof) => verifyOnChain(proof),
}), handler);
```

## Security

- Validate payment proofs on-chain before granting access
- Never log raw proof headers
- Use HTTPS for all payment-gated endpoints

## Versioning

This package follows [Semantic Versioning](https://semver.org/).

## License

MIT © Devcyprian
