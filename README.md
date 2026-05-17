# @stellar-ai-payments/adapters

[![CI](https://github.com/Devcyprian/stellar-ai-payments-adapters/actions/workflows/ci.yml/badge.svg)](https://github.com/Devcyprian/stellar-ai-payments-adapters/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Stellar Wave](https://img.shields.io/badge/Stellar-Wave%205-7b2d8b)](https://communityfund.stellar.org)
[![npm](https://img.shields.io/badge/npm-%40stellar--ai--payments%2Fadapters-blue)](https://www.npmjs.com/package/@stellar-ai-payments/adapters)

> **Framework adapters that connect Stellar payment capabilities to the most widely-used AI agent frameworks — LangChain, OpenAI function calling, Claude tool use, and Express middleware — with zero boilerplate.**

---

## Why This Matters for the Stellar Ecosystem

AI agent frameworks (LangChain, OpenAI, Claude) are the primary way developers build autonomous agents today. Without first-class Stellar adapters, agent developers must write custom integration code for every framework — a significant barrier to adoption.

This package eliminates that barrier by providing:

- **LangChain tools** — Drop-in tools for `stellar_send_payment` and `stellar_get_balance` compatible with any LangChain agent
- **OpenAI function calling** — Ready-to-use tool definitions and a dispatcher for GPT-4o and GPT-4-turbo
- **Claude tool use** — Anthropic-format tool definitions and dispatcher for Claude 3.5 Sonnet and beyond
- **Express middleware** — `paymentGate()` middleware that enforces x402 payment before granting route access, with proof decoding utilities

Every adapter is framework-agnostic at its core — you provide the payment executor, the adapter handles the protocol.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                    AI Framework / Application                    │
│                                                                  │
│  ┌────────────┐  ┌─────────────┐  ┌──────────┐  ┌───────────┐  │
│  │ LangChain  │  │   OpenAI    │  │  Claude  │  │  Express  │  │
│  │   Agent    │  │  GPT-4o     │  │ Sonnet   │  │   App     │  │
│  └─────┬──────┘  └──────┬──────┘  └────┬─────┘  └─────┬─────┘  │
│        └────────────────┴──────────────┴───────────────┘        │
│                              │                                   │
│              @stellar-ai-payments/adapters                       │
│  ┌──────────────┬────────────────┬──────────┬──────────────────┐ │
│  │  langchain/  │   openai/      │ claude/  │   express/       │ │
│  │  tools       │   tools +      │ tools +  │   paymentGate()  │ │
│  │  safeExec    │   dispatcher   │ dispatch │   decodeProof()  │ │
│  └──────────────┴────────────────┴──────────┴──────────────────┘ │
│                              │                                   │
│              @stellar-ai-payments/sdk (peer dep)                 │
└──────────────────────────────┼───────────────────────────────────┘
                               │
                    Stellar Network / Horizon
```

---

## Repository Structure

```
stellar-ai-payments-adapters/
├── src/
│   ├── langchain/
│   │   └── index.ts      # createStellarPaymentTool, createBalanceCheckTool,
│   │                     # safeExecutor, validateToolInput, withTimeout
│   ├── openai/
│   │   └── index.ts      # stellarTools (OpenAI format), dispatchToolCall,
│   │                     # isStellarTool, STELLAR_TOOL_COUNT
│   ├── claude/
│   │   └── index.ts      # stellarTools (Claude format), dispatchClaudeToolUse,
│   │                     # isStellarClaudeTool, STELLAR_CLAUDE_TOOL_COUNT
│   ├── express/
│   │   └── index.ts      # paymentGate(), attachPaymentContext(),
│   │                     # decodeProof(), validatePaymentMemo(),
│   │                     # HTTP_PAYMENT_REQUIRED
│   ├── version.ts        # ADAPTERS_VERSION
│   └── index.ts          # Single entry point
├── tests/
│   ├── langchain.test.ts  # Tool schema, call, safeExecutor, validateToolInput, withTimeout
│   ├── openai.test.ts     # Tool format, dispatcher, isStellarTool
│   ├── claude.test.ts     # Tool format, dispatcher, isStellarClaudeTool
│   └── express.test.ts    # paymentGate (402/200), proof encoding, decodeProof, memo validation
├── .github/
│   ├── workflows/ci.yml
│   ├── CODEOWNERS
│   └── ISSUE_TEMPLATE/stellar_wave_task.md
├── .env.example
├── package.json           # Ready for npm publish as @stellar-ai-payments/adapters
├── tsconfig.json
├── jest.config.js
├── CONTRIBUTING.md
├── SECURITY.md
├── CHANGELOG.md
└── LICENSE                # MIT
```

---

## Installation

```bash
npm install @stellar-ai-payments/adapters
```

Peer dependencies (install only what you use):

```bash
npm install @langchain/core          # for LangChain adapter
npm install express                  # for Express middleware
# OpenAI and Claude adapters have no peer deps — just use the tool definitions
```

---

## Usage

### LangChain

```typescript
import { createStellarPaymentTool, createBalanceCheckTool, safeExecutor } from '@stellar-ai-payments/adapters';

// Payment tool — you provide the executor
const payTool = createStellarPaymentTool(
  safeExecutor(async ({ destination, amount, asset, memo }) => {
    const txHash = await submitStellarPayment({ destination, amount, asset, memo });
    return { success: true, txHash };
  })
);

// Balance tool
const balanceTool = createBalanceCheckTool(async (publicKey) => {
  return await getStellarBalance(publicKey);
});

// Add to your LangChain agent
const agent = createReactAgent({ llm, tools: [payTool, balanceTool] });
```

### OpenAI Function Calling

```typescript
import OpenAI from 'openai';
import { stellarTools, dispatchToolCall, isStellarTool } from '@stellar-ai-payments/adapters';

const openai = new OpenAI();

const response = await openai.chat.completions.create({
  model: 'gpt-4o',
  tools: stellarTools,   // includes stellar_send_payment + stellar_get_balance
  messages,
});

// Handle tool calls
const toolMessages = await Promise.all(
  (response.choices[0].message.tool_calls ?? []).map((call) =>
    dispatchToolCall(
      call.id,
      call.function.name,
      JSON.parse(call.function.arguments),
      {
        stellar_send_payment: async ({ destination, amount }) => {
          const txHash = await submitPayment(destination, amount);
          return `Payment sent. txHash: ${txHash}`;
        },
        stellar_get_balance: async ({ publicKey }) => {
          return `Balance: ${await getBalance(publicKey)} XLM`;
        },
      }
    )
  )
);
```

### Claude Tool Use

```typescript
import Anthropic from '@anthropic-ai/sdk';
import { stellarTools, dispatchClaudeToolUse } from '@stellar-ai-payments/adapters';

const anthropic = new Anthropic();

const response = await anthropic.messages.create({
  model: 'claude-3-5-sonnet-20241022',
  max_tokens: 1024,
  tools: stellarTools,   // Anthropic input_schema format
  messages,
});

for (const block of response.content) {
  if (block.type === 'tool_use') {
    const result = await dispatchClaudeToolUse(
      block.id,
      block.name,
      block.input as Record<string, unknown>,
      {
        stellar_send_payment: async ({ destination, amount }) =>
          `Sent ${amount} XLM to ${destination}`,
        stellar_get_balance: async ({ publicKey }) =>
          `Balance: ${await getBalance(publicKey as string)} XLM`,
      }
    );
    // Add result to next message turn
  }
}
```

### Express Middleware (x402 Payment Gating)

```typescript
import express from 'express';
import { paymentGate, decodeProof, validatePaymentMemo } from '@stellar-ai-payments/adapters';

const app = express();

// Gate any route behind a Stellar payment
app.get('/api/premium-data', paymentGate({
  amount: '1000000',      // 0.1 XLM in stroops
  asset: 'XLM',
  destination: 'G...',   // your Stellar account
  memo: 'api-access',
  verifyProof: async (proofHeader) => {
    const proof = decodeProof<{ txHash: string; ledger: number }>(proofHeader);
    return await verifyTransactionOnHorizon(proof.txHash, proof.ledger);
  },
}), (req, res) => {
  res.json({ data: 'premium content' });
});

// Clients without X-Payment-Proof get:
// HTTP 402 + X-Payment-Details: <base64 JSON with amount/asset/destination>
```

---

## Utilities Reference

| Export | Module | Description |
|--------|--------|-------------|
| `createStellarPaymentTool(executor)` | langchain | LangChain tool for sending payments |
| `createBalanceCheckTool(getBalance)` | langchain | LangChain tool for balance queries |
| `safeExecutor(executor)` | langchain | Wraps executor to catch errors gracefully |
| `validateToolInput(input, required)` | langchain | Validate required fields before dispatch |
| `withTimeout(fn, ms)` | langchain | Race a promise against a timeout |
| `stellarTools` | openai | OpenAI-format tool array |
| `dispatchToolCall(id, name, args, handlers)` | openai | Route OpenAI tool call to handler |
| `isStellarTool(name)` | openai | Guard for known tool names |
| `stellarTools` | claude | Anthropic-format tool array |
| `dispatchClaudeToolUse(id, name, input, handlers)` | claude | Route Claude tool_use to handler |
| `isStellarClaudeTool(name)` | claude | Guard for known tool names |
| `paymentGate(options)` | express | x402 payment-gating middleware |
| `attachPaymentContext(getContext)` | express | Attach payment context to request |
| `decodeProof<T>(header)` | express | Decode base64 proof header to JSON |
| `validatePaymentMemo(memo)` | express | Validate memo ≤ 28 bytes |
| `HTTP_PAYMENT_REQUIRED` | express | `402` constant |

---

## Development

```bash
npm install
npm test          # Jest with coverage
npm run lint      # ESLint
npm run build     # tsc → dist/
```

---

## Stellar Ecosystem Alignment

| Adapter | AI Framework | Stellar Protocol |
|---------|-------------|-----------------|
| LangChain | [LangChain](https://langchain.com) | x402 + MPP via SDK |
| OpenAI | [OpenAI Function Calling](https://platform.openai.com/docs/guides/function-calling) | x402 + MPP via SDK |
| Claude | [Anthropic Tool Use](https://docs.anthropic.com/en/docs/build-with-claude/tool-use) | x402 + MPP via SDK |
| Express | [Express.js](https://expressjs.com) | [x402 on Stellar](https://stellar.org/x402) |

---

## Related Packages

| Package | Description |
|---------|-------------|
| [`stellar-ai-payments-sdk`](https://github.com/Devcyprian/stellar-ai-payments-sdk) | Core TypeScript SDK (x402, MPP, session keys, fee sponsorship) |
| [`stellar-ai-payments-contracts`](https://github.com/Devcyprian/stellar-ai-payments-contracts) | Rust/Soroban contracts |
| [`stellar-ai-payments-docs`](https://github.com/Devcyprian/stellar-ai-payments-docs) | Full documentation site |

---

## Contributing

This project participates in **Stellar Wave 5** via [Drips Wave](https://drips.network/wave). Issues labeled `wave5` are open for community contributors.

See [CONTRIBUTING.md](CONTRIBUTING.md) for branch model, commit format, and PR checklist.

---

## License

MIT © 2026 [Devcyprian](https://github.com/Devcyprian)
