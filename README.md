# RentWar

RentWar là một game chiếm lãnh thổ bằng dòng tiền thuê thời gian thực, chạy trên Unicity Testnet v2, sử dụng **Sphere SDK**. Game bao gồm một "Territory Engine" phân giải xung đột tự động và các Client Agent do người chơi thiết lập ngân sách/chiến lược. 

**GIỚI HẠN KIẾN TRÚC DEMO**:
- Rent "streaming" được mô phỏng bằng các tick rời rạc tần suất cao (3-5 giây) qua các khoản thanh toán `sphere.payments.send()` siêu nhỏ. SDK hiện chưa có primitive streaming thật.
- Territory Engine đóng vai trò custodial (nắm giữ ví escrow riêng biệt cho mỗi Cell trong demo này).

## Cấu Trúc Dự Án

- `engine/`: Territory Engine. Chạy WebSocket server ở port **3001**.
- `client-agent/`: Người chơi tự trị mẫu. Có thể chạy nhiều instance.
- `dashboard/`: React Dashboard hiển thị real-time ở port **5173**.

## Proof of No Human-in-the-Loop

Hệ thống hoàn toàn **Agentic**. 
- Không có endpoint "force capture" hay "force evict" nào trong codebase. 
- Mọi logic chiếm ô diễn ra tự động trong `tickEngine.ts` tại hàm `transferCellOwnership()`.
- Client Agent chạy vòng lặp để quyết định rent_rate mỗi tick dựa trên ngân sách và thuật toán của nó. Không cần xác nhận của con người ở mỗi hành động tấn công/phòng thủ.

## Hướng Dẫn Chạy

1. **Clone & Cài đặt**
   Copy file `.env.example` thành `.env` và điền cấu hình (Mnemonic của Engine và các Agent).

2. **Chạy Territory Engine**
   ```bash
   cd engine
   npm install
   npm run start
   ```

3. **Chạy Client Agents**
   Mở terminal khác, chạy nhiều agent:
   ```bash
   cd client-agent
   npm install
   npm run start:agentA
   npm run start:agentB
   ```

4. **Chạy Dashboard**
   Mở terminal khác:
   ```bash
   cd dashboard
   npm install
   npm run dev
   ```

## Kịch Bản Demo Đề Xuất

- **Kịch bản 1**: Khởi động Engine. Chạy Agent A mục tiêu chiếm ô "3-3" với rent là 5 UCT. Ô chuyển quyền cho Agent A. Sau đó, chạy Agent B mục tiêu chiếm ô "3-3" với rent 10 UCT. Xem Engine tự động gọi `[AGENTIC-DECISION]` để kick Agent A và chuyển quyền cho B mà không cần thao tác người dùng. Dashboard nháy đỏ (chuyển quyền).
- **Kịch bản 2**: Agent B tiếp tục trả tiền cho đến khi hết ngân sách. Ngay khi budget cạn kiệt, Agent B không trả được tick, `[AGENTIC-DECISION]` tự động mở khoá ô "3-3" cho Agent C (đang trong hàng đợi).
