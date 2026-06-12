// Simple Foundry / Azure OpenAI chatbot.
// Run:  npm install  &&  node chat.js
// Type your message and press Enter. Type "exit" to quit.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import readline from "node:readline";
import OpenAI, { AzureOpenAI } from "openai";

// ---- Config ----------------------------------------------------------------
// Settings come from ./config.json (gitignored). Copy config.example.json
// to config.json and fill in your API key.
const __dirname = dirname(fileURLToPath(import.meta.url));
const configPath = resolve(__dirname, "config.json");

let config;
try {
  config = JSON.parse(readFileSync(configPath, "utf8"));
} catch (err) {
  console.error(`ERROR: Could not read ${configPath}`);
  console.error("Copy config.example.json to config.json and add your API key.");
  process.exit(1);
}

const API_KEY = config.apiKey;
const ENDPOINT = config.endpoint;
const API_VERSION = config.apiVersion;
let DEPLOYMENT = config.deployment;

// Pass "local" on the command line to use Foundry Local; otherwise use Azure.
//   node chat.js          -> Azure cloud
//   node chat.js local    -> Foundry Local
const UseFoundryLocal = process.argv.slice(2).includes("local");

if (!API_KEY || API_KEY === "PUT-YOUR-KEY-HERE") {
  console.error("ERROR: Set apiKey in config.json.");
  process.exit(1);
}


let client;
if (UseFoundryLocal) {
    // Foundry Local: plain OpenAI-compatible REST. No apiVersion, no deployment.
    // apiKey is required by the SDK but ignored by the local server.
    // Foundry Local should be running with a loaded model
    // Example : foundry model run phi-4-mini
    // You can check the service status to verify the port
    // Example: foundry service status
    // Confirm the model id and port with: curl http://127.0.0.1:51452/v1/models
    DEPLOYMENT = "Phi-4-mini-instruct-generic-cpu:5";
    client = new OpenAI({
        baseURL: "http://127.0.0.1:51452/v1",
        apiKey: "not-needed",
    });
}
else
{
    // Azure Foundry cloud client.
    if (!API_VERSION) {
        console.error("ERROR: config.json must include apiVersion when using Azure.");
        process.exit(1);
    }
    client = new AzureOpenAI({
        endpoint: ENDPOINT,
        apiKey: API_KEY,
        apiVersion: API_VERSION,
        deployment: DEPLOYMENT,
    });
}

const messages = [
  { role: "system", content: "You are a helpful assistant.  Introduce yourself by telling me what model you are running." },
];

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((resolve) => rl.question(q, resolve));

console.log(`Chatting with ${DEPLOYMENT} on ${client.baseURL}`);
console.log('Type "exit" to quit.\n');

while (true) {
  const user = (await ask("You: ")).trim();
  if (!user) continue;
  if (user.toLowerCase() === "exit") break;

  messages.push({ role: "user", content: user });

  try {
    const res = await client.chat.completions.create({
      model: DEPLOYMENT, 
      messages,
      temperature: 0.7,
    });
    const reply = res.choices[0]?.message?.content ?? "(no content)";
    messages.push({ role: "assistant", content: reply });
    console.log(`\nAssistant: ${reply}\n`);
  } catch (err) {
    console.error("\nRequest failed:", err?.status ?? "", err?.message ?? err);
    console.error("Check DEPLOYMENT name, API_VERSION, and API_KEY.\n");
    messages.pop(); // drop the failed user turn so history stays clean
  }
}

rl.close();
