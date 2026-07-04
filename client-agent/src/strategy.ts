export interface MapState {
  cells: any[];
  treasury: number;
  scores: Record<string, number>;
}

export class AgentStrategy {
  private budget: number;
  private currentTarget: string | null;
  private currentRentRate: number;
  private nametag: string;

  constructor(nametag: string, initialBudget: number, initialTarget: string, initialRent: number) {
    this.nametag = nametag;
    this.budget = initialBudget;
    this.currentTarget = initialTarget;
    this.currentRentRate = initialRent;
  }

  // Được gọi mỗi khi nhận được state mới từ server
  evaluate(state: MapState, ws: any) {
    if (!this.currentTarget || this.budget <= 0) return;

    const cell = state.cells.find(c => c.id === this.currentTarget);
    if (!cell) return;

    // Phân tích ROI và quyết định (Agentic behavior)
    // Nếu agent khác đang giữ ô và trả cao hơn/bằng mình, và ngân sách mình còn đủ
    if (cell.currentHolder !== this.nametag && cell.currentRentRate >= this.currentRentRate) {
      if (this.budget > cell.currentRentRate * 10) { // Nếu còn đủ tiền cho ít nhất 10 ticks
        // Tự động tăng bid để giật lại
        const newBid = cell.currentRentRate + 1;
        this.currentRentRate = newBid;
        console.log(`[STRATEGY] Đối thủ đang giữ ô ${this.currentTarget} với rent ${cell.currentRentRate}. Tự động nâng bid lên ${newBid} UCT.`);
        
        ws.send(JSON.stringify({
          type: 'UPDATE_BID',
          nametag: this.nametag,
          targetCellId: this.currentTarget,
          desiredRentRate: newBid
        }));
      } else {
        console.log(`[STRATEGY] Ngân sách sắp cạn (${this.budget}), từ bỏ ô ${this.currentTarget}.`);
        this.currentTarget = null;
        this.currentRentRate = 0;
        ws.send(JSON.stringify({
          type: 'UPDATE_BID',
          nametag: this.nametag,
          targetCellId: null,
          desiredRentRate: 0
        }));
      }
    }
  }

  // Giả lập trừ ngân sách ở client side để đồng bộ với server
  deductBudget(amount: number) {
    this.budget -= amount;
  }
}
