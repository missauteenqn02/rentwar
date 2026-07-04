import 'dotenv/config';
import { WebSocket } from 'ws';
import { AgentStrategy } from './strategy';
import { Sphere, createNodeProviders } from '@unicitylabs/sphere-sdk';

const prefix = process.env.AGENT_PREFIX || 'AGENT_A';
const mnemonic = process.env[`${prefix}_MNEMONIC`];
const targetCell = process.env[`${prefix}_TARGET_CELL`] || "3-3";
const budget = parseInt(process.env[`${prefix}_BUDGET`] || "100");
const initialRent = parseInt(process.env[`${prefix}_RENT_RATE`] || "5");

const ENGINE_URL = process.env.VITE_ENGINE_URL || 'ws://localhost:3001';

async function startAgent() {
  if (!mnemonic) throw new Error(`Thiếu ${prefix}_MNEMONIC trong .env`);

  console.log(`[Agent ${prefix}] Khởi tạo kết nối Sphere...`);
  const providers = createNodeProviders({ network: 'testnet' });
  const sphere = await Sphere.init({
    providers,
    mnemonic,
    autoGenerate: true,
    nametag: `${prefix.toLowerCase()}-${Date.now()}`
  });

  console.log(`[Agent] Đã khởi tạo Sphere. Nametag: ${sphere.nametag}`);
  
  const strategy = new AgentStrategy(sphere.nametag, budget, targetCell, initialRent);
  const ws = new WebSocket(ENGINE_URL);

  ws.on('open', () => {
    console.log(`[Agent] Đã kết nối Territory Engine.`);
    ws.send(JSON.stringify({
      type: 'REGISTER_AGENT',
      nametag: sphere.nametag,
      budget,
      targetCellId: targetCell,
      desiredRentRate: initialRent
    }));
  });

  ws.on('message', (message: string) => {
    try {
      const state = JSON.parse(message.toString());
      if (state.type === 'MAP_STATE') {
        strategy.evaluate(state, ws);
      }
    } catch (err) {
      console.error("Lỗi parse WS:", err);
    }
  });

  ws.on('close', () => console.log("[Agent] Ngắt kết nối từ Engine."));
}

startAgent().catch(console.error);
