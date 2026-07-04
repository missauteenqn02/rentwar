export interface Cell {
  id: string; // e.g. "3-5"
  escrowNametag: string;
  currentHolder: string | null;
  currentRentRate: number; // UCT/tick
  lastTickTimestamp: number;
  totalRentCollected: number;
}

export interface AgentSession {
  nametag: string;
  budgetRemainingUCT: number;
  targetCellId: string | null;
  desiredRentRate: number;
  status: "bidding" | "holding" | "withdrawn" | "bankrupt";
}

export const MAP_SIZE = 8;
export const allCells: Cell[] = [];
export const agentSessions = new Map<string, AgentSession>();
export let mapTreasury = 0;
export const agentScores = new Map<string, number>();

export function addTreasury(amount: number) {
  mapTreasury += amount;
}

export function addAgentScore(agent: string, score: number) {
  const current = agentScores.get(agent) || 0;
  agentScores.set(agent, current + score);
}

export function initCells(engineNametag: string) {
  for (let r = 0; r < MAP_SIZE; r++) {
    for (let c = 0; c < MAP_SIZE; c++) {
      allCells.push({
        id: `${r}-${c}`,
        escrowNametag: `${engineNametag}-escrow`, // Dùng chung 1 ví escrow tượng trưng cho demo
        currentHolder: null,
        currentRentRate: 0,
        lastTickTimestamp: Date.now(),
        totalRentCollected: 0
      });
    }
  }
}

export function getActiveBidsForCell(cellId: string) {
  const bids: AgentSession[] = [];
  agentSessions.forEach(session => {
    if (session.targetCellId === cellId && session.desiredRentRate > 0 && session.budgetRemainingUCT > 0) {
      bids.push(session);
    }
  });
  // Sort descending by desired rent rate
  return bids.sort((a, b) => b.desiredRentRate - a.desiredRentRate);
}

export function registerAgentSession(nametag: string, budget: number, targetCellId: string, desiredRentRate: number) {
  agentSessions.set(nametag, {
    nametag,
    budgetRemainingUCT: budget,
    targetCellId,
    desiredRentRate,
    status: "bidding"
  });
}
