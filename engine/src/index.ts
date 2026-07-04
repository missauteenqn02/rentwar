import 'dotenv/config';
import { WebSocketServer, WebSocket } from 'ws';
import { initSphere, engineSphere } from './sphere';
import { initCells, allCells, registerAgentSession, mapTreasury, agentScores, agentSessions } from './cellStore';
import { runTickLoop } from './tickEngine';

const PORT = parseInt(process.env.ENGINE_PORT || '3001');
const TICK_INTERVAL_MS = parseInt(process.env.TICK_INTERVAL_MS || '5000');

const wss = new WebSocketServer({ port: PORT });

async function startEngine() {
  console.log("Khởi động Territory Engine...");
  const mnemonic = process.env.ENGINE_MNEMONIC;
  if (!mnemonic) throw new Error("Thiếu ENGINE_MNEMONIC trong .env");
  
  await initSphere(mnemonic);
  initCells(engineSphere.nametag);
  
  wss.on('connection', (ws: WebSocket) => {
    ws.on('message', (message: string) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === 'REGISTER_AGENT') {
          registerAgentSession(data.nametag, data.budget, data.targetCellId, data.desiredRentRate);
          console.log(`[WS] Agent ${data.nametag} tham gia. Ngân sách: ${data.budget}, Mục tiêu: ${data.targetCellId}, Bid: ${data.desiredRentRate}`);
        } else if (data.type === 'UPDATE_BID') {
          const session = agentSessions.get(data.nametag);
          if (session) {
             session.desiredRentRate = data.desiredRentRate;
             session.targetCellId = data.targetCellId;
             console.log(`[WS] Agent ${data.nametag} cập nhật Bid: ${data.desiredRentRate} cho ô ${data.targetCellId}`);
          }
        }
      } catch (err) {
        console.error("Lỗi parse WS message:", err);
      }
    });
    
    // Gửi state lần đầu ngay khi kết nối
    ws.send(JSON.stringify(getMapState()));
  });

  setInterval(async () => {
    await runTickLoop();
    broadcastMapState();
  }, TICK_INTERVAL_MS);
  
  console.log(`Territory Engine chạy tại ws://localhost:${PORT}`);
}

function getMapState() {
  return {
    type: 'MAP_STATE',
    cells: allCells,
    treasury: mapTreasury,
    scores: Object.fromEntries(agentScores)
  };
}

function broadcastMapState() {
  const payload = JSON.stringify(getMapState());
  wss.clients.forEach(client => {
    if (client.readyState === 1 /* OPEN */) {
      client.send(payload);
    }
  });
}

startEngine().catch(console.error);
