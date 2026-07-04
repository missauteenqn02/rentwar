import { allCells, getActiveBidsForCell, Cell, agentSessions, addTreasury, addAgentScore, AgentSession } from './cellStore';
import { sendRentTx, sendNotification } from './sphere';

export function releaseCell(cell: Cell) {
  if (cell.currentHolder) {
    const prevHolder = cell.currentHolder;
    console.log(`[AGENTIC-DECISION] Agent ${prevHolder} không đủ tiền trả tick này. Giải phóng ô ${cell.id}.`);
    sendNotification(prevHolder, `Bạn đã bị mất ô ${cell.id} do không đủ ngân sách trả rent!`);
    
    const session = agentSessions.get(prevHolder);
    if (session) {
      session.status = session.budgetRemainingUCT <= 0 ? "bankrupt" : "withdrawn";
    }
  }
  cell.currentHolder = null;
  cell.currentRentRate = 0;
}

export function transferCellOwnership(cell: Cell, newHolderSession: AgentSession) {
  if (cell.currentHolder) {
    console.log(`[AGENTIC-DECISION] Agent ${newHolderSession.nametag} trả cao hơn (${newHolderSession.desiredRentRate} > ${cell.currentRentRate}). Chuyển quyền sở hữu ô ${cell.id} từ ${cell.currentHolder} sang ${newHolderSession.nametag} ngay lập tức.`);
    sendNotification(cell.currentHolder, `Bạn đã bị mất ô ${cell.id} vào tay ${newHolderSession.nametag}!`);
  } else {
    console.log(`[AGENTIC-DECISION] Ô ${cell.id} đang trống. Giao quyền sở hữu cho ${newHolderSession.nametag} với rent ${newHolderSession.desiredRentRate}.`);
  }
  
  cell.currentHolder = newHolderSession.nametag;
  cell.currentRentRate = newHolderSession.desiredRentRate;
  newHolderSession.status = "holding";
}

export async function chargeRentTick(cell: Cell) {
  const holderSession = agentSessions.get(cell.currentHolder!);
  if (!holderSession) return;
  
  holderSession.budgetRemainingUCT -= cell.currentRentRate;
  
  // Gửi giao dịch thật qua Sphere SDK
  const success = await sendRentTx(cell.currentRentRate, `rent-tick-${cell.id}`);
  if (success) {
    cell.totalRentCollected += cell.currentRentRate;
    cell.lastTickTimestamp = Date.now();
    
    // Cộng treasury và điểm sở hữu
    addTreasury(cell.currentRentRate);
    addAgentScore(holderSession.nametag, cell.currentRentRate);
    
    console.log(`[Tick] Ô ${cell.id} thu thành công ${cell.currentRentRate} UCT từ ${holderSession.nametag}. Điểm và Treasury đã cập nhật.`);
  }
}

export async function runTickLoop() {
  console.log("=== BẮT ĐẦU TICK LOOP ===");
  for (const cell of allCells) {
    const bids = getActiveBidsForCell(cell.id);
    const highestBid = bids[0]; // Đã được sort giảm dần

    // Nếu agent hiện tại không đủ trả tiền cho tick này
    if (cell.currentHolder) {
      const currentHolderSession = agentSessions.get(cell.currentHolder);
      if (!currentHolderSession || currentHolderSession.budgetRemainingUCT < cell.currentRentRate || currentHolderSession.desiredRentRate <= 0) {
        releaseCell(cell);
      }
    }

    // Nếu có agent khác trả cao hơn
    if (highestBid && highestBid.desiredRentRate > cell.currentRentRate) {
      transferCellOwnership(cell, highestBid);
    }

    // Tiến hành thu rent cho tick hiện tại nếu ô đang có chủ
    if (cell.currentHolder) {
      await chargeRentTick(cell);
    }
  }
}
