import { useEffect, useState, useRef } from 'react'

interface Cell {
  id: string;
  currentHolder: string | null;
  currentRentRate: number;
}

interface MapState {
  cells: Cell[];
  treasury: number;
  scores: Record<string, number>;
}

// Hàm hash tạo màu từ nametag
function stringToColor(str: string) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const c = (hash & 0x00FFFFFF).toString(16).toUpperCase();
  return '#' + '00000'.substring(0, 6 - c.length) + c;
}

function App() {
  const [gameState, setGameState] = useState<MapState | null>(null);
  const prevHoldersRef = useRef<Record<string, string | null>>({});
  const [flashCells, setFlashCells] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // Kết nối websocket (fallback localhost:3001 nếu ko có env)
    const wsUrl = import.meta.env.VITE_ENGINE_URL || 'ws://localhost:3001';
    const ws = new WebSocket(wsUrl);
    
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'MAP_STATE') {
          const state = data as MapState;
          
          // Kiểm tra flash effect khi đổi chủ
          const newFlashes: Record<string, boolean> = {};
          state.cells.forEach(cell => {
            const prev = prevHoldersRef.current[cell.id];
            if (prev !== undefined && prev !== cell.currentHolder) {
              newFlashes[cell.id] = true;
              // Xóa flash sau 500ms
              setTimeout(() => {
                setFlashCells(f => ({ ...f, [cell.id]: false }));
              }, 500);
            }
            prevHoldersRef.current[cell.id] = cell.currentHolder;
          });

          if (Object.keys(newFlashes).length > 0) {
            setFlashCells(prev => ({ ...prev, ...newFlashes }));
          }

          setGameState(state);
        }
      } catch (e) {
        console.error("Parse WS error", e);
      }
    };

    return () => ws.close();
  }, []);

  if (!gameState) {
    return <div className="loading">Đang kết nối Territory Engine...</div>;
  }

  // Sắp xếp điểm số giảm dần
  const sortedScores = Object.entries(gameState.scores).sort(([, a], [, b]) => b - a);

  return (
    <div className="glass-panel">
      <div className="header">
        <div>
          <h1 style={{ margin: '0 0 4px 0' }}>RentWar</h1>
          <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.9rem' }}>Real-time Agentic Map</div>
        </div>
        <div className="stats-box">
          <h3 style={{ margin: 0, color: '#38bdf8' }}>Treasury (UCT)</h3>
          <h2 style={{ margin: 0, fontSize: '2rem' }}>{gameState.treasury}</h2>
        </div>
      </div>

      <div className="top-agents">
        <h4 style={{ margin: '0 0 8px 0', color: '#34d399' }}>Top Agents (Điểm tích luỹ)</h4>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          {sortedScores.length === 0 && <span style={{color: '#666'}}>Chưa có ai</span>}
          {sortedScores.map(([agent, score]) => (
            <div key={agent} className="agent-score">
              <span style={{ color: stringToColor(agent), fontWeight: 'bold' }}>{agent}</span>: {score}
            </div>
          ))}
        </div>
      </div>

      <div className="grid-container">
        {gameState.cells.map(cell => {
          const isFlashing = flashCells[cell.id];
          const bgColor = cell.currentHolder ? stringToColor(cell.currentHolder) : 'rgba(255, 255, 255, 0.05)';
          
          // Thanh rent bar hiển thị rent hiện tại (tối đa biểu diễn đồ họa là 20 UCT cho đẹp, có thể tràn)
          const rentPercent = Math.min((cell.currentRentRate / 20) * 100, 100);

          return (
            <div 
              key={cell.id} 
              className={`cell ${isFlashing ? 'flash-effect' : ''}`}
              style={{
                backgroundColor: cell.currentHolder ? `${bgColor}33` : bgColor, // Thêm độ trong suốt
                border: cell.currentHolder ? `2px solid ${bgColor}` : '1px solid rgba(255, 255, 255, 0.1)',
                boxShadow: cell.currentHolder ? `inset 0 0 20px ${bgColor}40` : 'none'
              }}
            >
              <div className="cell-info">
                <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)' }}>{cell.id}</div>
                {cell.currentHolder ? (
                  <>
                    <div style={{ fontWeight: 'bold', marginTop: '4px', color: bgColor }}>
                      {cell.currentHolder.split('-')[0]} {/* Chỉ hiện prefix cho gọn */}
                    </div>
                    <div style={{ fontSize: '1.1rem', marginTop: '4px' }}>
                      {cell.currentRentRate} <span style={{fontSize:'0.6rem'}}>UCT</span>
                    </div>
                  </>
                ) : (
                  <div style={{ color: 'rgba(255,255,255,0.3)', marginTop: '4px' }}>Trống</div>
                )}
              </div>
              
              {cell.currentHolder && (
                <div className="rent-bar-container">
                  <div className="rent-bar" style={{ width: `${rentPercent}%`, backgroundColor: bgColor }}></div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  )
}

export default App
