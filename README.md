# genchatclient

A minimal Node.js command-line chatbot that talks to an LLM through either:

- **Microsoft Foundry (cloud)** via the Azure OpenAI-compatible API, or
- **Foundry Local** running on your own machine.

The same script, [`chat.js`](chat.js), targets either backend depending on a command-line flag.

## Requirements

- [Node.js](https://nodejs.org/) 18 or newer (uses ES modules and top-level `await`)
- An Azure Foundry endpoint with a deployed model (for cloud mode), **and/or**
- [Foundry Local](https://learn.microsoft.com/azure/ai-foundry/foundry-local/) installed with at least one model pulled (for local mode)

## Setup

1. Install dependencies:
   ```powershell
   npm install
   ```

2. Create your config file from the template:
   ```powershell
   Copy-Item config.example.json config.json
   ```

3. Edit `config.json` and fill in your Azure Foundry details:
   ```json
   {
     "apiKey": "<your-azure-foundry-api-key>",
     "endpoint": "https://<your-resource>.services.ai.azure.com/",
     "deployment": "gpt-4.1",
     "apiVersion": "2024-10-21"
   }
   ```
   `config.json` is gitignored so your key won't be committed.

   > Even when running in local mode, the script reads `config.json` for the API key check. You can leave the Azure values pointing at a real deployment, or set `apiKey` to any non-empty placeholder if you only ever run locally.

## Running

### Azure Foundry (cloud)
```powershell
node chat.js
```
Uses the `endpoint`, `deployment`, `apiKey`, and `apiVersion` from `config.json`.

### Foundry Local
First start a model with the Foundry CLI (in a separate terminal):
```powershell
foundry model run phi-4-mini
foundry service status         # note the port, e.g. 51452
```

Verify the model is reachable and grab its exact id:
```powershell
curl http://127.0.0.1:51452/v1/models
```
The `id` field (e.g. `Phi-4-mini-instruct-generic-cpu:5`) is what `chat.js` uses as the model name.

Then run the chat with the `local` flag:
```powershell
node chat.js local
```

> If your Foundry Local port or model id differs from the defaults, update the constants in the `if (UseFoundryLocal)` block of [`chat.js`](chat.js) (`baseURL` and `DEPLOYMENT`).

## Using the chat

- Type a message and press **Enter** to send.
- Conversation history is preserved across turns.
- Type **`exit`** (or Ctrl+C) to quit.

Example session:
```
Chatting with Phi-4-mini-instruct-generic-cpu:5 on http://127.0.0.1:51452/v1
Type "exit" to quit.

You: Hello
Assistant: Hi! I'm running on the Phi-4-mini-instruct model...

You: exit
```

## How it works

- Both modes use the official [`openai`](https://www.npmjs.com/package/openai) Node SDK.
- **Cloud mode** instantiates `AzureOpenAI`, which routes requests through Azure's `/openai/deployments/<name>/chat/completions?api-version=...` URL shape.
- **Local mode** instantiates the plain `OpenAI` client with `baseURL` pointing at Foundry Local's OpenAI-compatible REST endpoint (`/v1/chat/completions`).
- The chat loop and message history are identical for both backends.

## Files

| File | Purpose |
| --- | --- |
| [`chat.js`](chat.js) | The chatbot entry point. |
| [`config.example.json`](config.example.json) | Template for `config.json` (committed). |
| `config.json` | Your real credentials (gitignored, not committed). |
| [`package.json`](package.json) | Project manifest and dependencies. |
| [`.gitignore`](.gitignore) | Excludes `node_modules/` and `config.json`. |

## Troubleshooting

- **`Could not read config.json`** — Run `Copy-Item config.example.json config.json` and add your key.
- **`The OPENAI_API_VERSION environment variable is missing`** — Add `apiVersion` to `config.json` (cloud mode requires it).
- **`Request failed: 404`** in local mode — Foundry Local isn't running or no model is loaded. Run `foundry service status` and `foundry model run <name>`.
- **Wrong port / model id** in local mode — Run `curl http://127.0.0.1:<port>/v1/models` and update `baseURL` and `DEPLOYMENT` in [`chat.js`](chat.js) to match.
- **`client is not defined`** — You're editing the conditional client block; make sure `let client;` is declared at the outer scope and only *assigned* (not redeclared with `let`) inside the `if`/`else`.
