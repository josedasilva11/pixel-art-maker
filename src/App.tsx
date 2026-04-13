import { useState, useCallback, useRef } from "react";
import "./App.css";

type Tool = "pen" | "eraser" | "fill" | "picker";

const SIZES = [16, 32, 64];
const PALETTE = [
  "#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#ffff00",
  "#ff00ff", "#00ffff", "#ff8800", "#8800ff", "#0088ff", "#88ff00",
  "#ff0088", "#884400", "#448800", "#004488", "#808080", "#c0c0c0",
];

function createGrid(size: number): string[][] {
  return Array.from({ length: size }, () => Array(size).fill(""));
}

function floodFill(grid: string[][], row: number, col: number, color: string): string[][] {
  const target = grid[row][col];
  if (target === color) return grid;
  const newGrid = grid.map((r) => [...r]);
  const stack: number[][] = [[row, col]];
  const size = grid.length;
  while (stack.length) {
    const [r, c] = stack.pop()!;
    if (r < 0 || r >= size || c < 0 || c >= size) continue;
    if (newGrid[r][c] !== target) continue;
    newGrid[r][c] = color;
    stack.push([r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]);
  }
  return newGrid;
}

export default function App() {
  const [size, setSize] = useState(16);
  const [grid, setGrid] = useState(() => createGrid(16));
  const [color, setColor] = useState("#000000");
  const [tool, setTool] = useState<Tool>("pen");
  const [showGrid, setShowGrid] = useState(true);
  const [history, setHistory] = useState<string[][][]>([]);
  const [redoStack, setRedoStack] = useState<string[][][]>([]);
  const [painting, setPainting] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  const pushHistory = useCallback((g: string[][]) => {
    setHistory((h) => [...h.slice(-30), g]);
    setRedoStack([]);
  }, []);

  const handleCellDown = (r: number, c: number) => {
    setPainting(true);
    const prev = grid.map((row) => [...row]);
    if (tool === "pen") {
      pushHistory(prev);
      setGrid((g) => { const ng = g.map((row) => [...row]); ng[r][c] = color; return ng; });
    } else if (tool === "eraser") {
      pushHistory(prev);
      setGrid((g) => { const ng = g.map((row) => [...row]); ng[r][c] = ""; return ng; });
    } else if (tool === "fill") {
      pushHistory(prev);
      setGrid(floodFill(prev, r, c, color));
    } else if (tool === "picker") {
      if (grid[r][c]) setColor(grid[r][c]);
    }
  };

  const handleCellEnter = (r: number, c: number) => {
    if (!painting) return;
    if (tool === "pen") {
      setGrid((g) => { const ng = g.map((row) => [...row]); ng[r][c] = color; return ng; });
    } else if (tool === "eraser") {
      setGrid((g) => { const ng = g.map((row) => [...row]); ng[r][c] = ""; return ng; });
    }
  };

  const undo = () => {
    if (!history.length) return;
    setRedoStack((r) => [...r, grid]);
    setGrid(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
  };

  const redo = () => {
    if (!redoStack.length) return;
    setHistory((h) => [...h, grid]);
    setGrid(redoStack[redoStack.length - 1]);
    setRedoStack((r) => r.slice(0, -1));
  };

  const clearCanvas = () => { pushHistory(grid); setGrid(createGrid(size)); };

  const changeSize = (s: number) => { setSize(s); setGrid(createGrid(s)); setHistory([]); setRedoStack([]); };

  const exportPng = () => {
    const canvas = document.createElement("canvas");
    const px = Math.max(4, Math.floor(512 / size));
    canvas.width = size * px; canvas.height = size * px;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let r = 0; r < size; r++)
      for (let c = 0; c < size; c++)
        if (grid[r][c]) { ctx.fillStyle = grid[r][c]; ctx.fillRect(c * px, r * px, px, px); }
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "pixel-art.png";
    a.click();
  };

  const cellSize = `calc(min(80vw, 560px) / ${size})`;

  return (
    <div className="app" onMouseUp={() => setPainting(false)} onMouseLeave={() => setPainting(false)}>
      <header>
        <h1>🎨 Pixel<span className="accent">Art</span> Maker</h1>
        <p className="subtitle">React + TypeScript</p>
      </header>
      <div className="workspace">
        <aside className="sidebar">
          <div className="panel">
            <h3>Tools</h3>
            <div className="tool-grid">
              {([["pen","✏️"],["eraser","🧹"],["fill","🪣"],["picker","💉"]] as [Tool,string][]).map(([t,icon])=>(
                <button key={t} className={`tool-btn ${tool===t?"active":""}`} onClick={()=>setTool(t)} title={t}>{icon}</button>
              ))}
            </div>
          </div>
          <div className="panel">
            <h3>Color</h3>
            <input type="color" value={color} onChange={e=>setColor(e.target.value)} className="color-input"/>
            <div className="palette">
              {PALETTE.map(c=>(
                <button key={c} className={`palette-btn ${color===c?"active":""}`} style={{background:c}} onClick={()=>setColor(c)}/>
              ))}
            </div>
          </div>
          <div className="panel">
            <h3>Grid Size</h3>
            <div className="size-btns">
              {SIZES.map(s=>(<button key={s} className={`size-btn ${size===s?"active":""}`} onClick={()=>changeSize(s)}>{s}x{s}</button>))}
            </div>
          </div>
          <div className="panel actions">
            <button onClick={undo} disabled={!history.length}>↩ Undo</button>
            <button onClick={redo} disabled={!redoStack.length}>↪ Redo</button>
            <button onClick={()=>setShowGrid(g=>!g)}>{showGrid?"🔲 Hide Grid":"⬜ Show Grid"}</button>
            <button onClick={clearCanvas}>🗑️ Clear</button>
            <button onClick={exportPng} className="export-btn">📥 Export PNG</button>
          </div>
        </aside>
        <div
          className={`grid-canvas ${showGrid?"with-grid":""}`}
          ref={gridRef}
          style={{gridTemplateColumns:`repeat(${size}, ${cellSize})`, gridTemplateRows:`repeat(${size}, ${cellSize})`}}
        >
          {grid.map((row,r)=>row.map((_cell,c)=>(
            <div key={`${r}-${c}`} className="pixel" style={{background:grid[r][c]||"transparent"}}
              onMouseDown={e=>{e.preventDefault();handleCellDown(r,c)}}
              onMouseEnter={()=>handleCellEnter(r,c)}
              onTouchStart={e=>{e.preventDefault();handleCellDown(r,c)}}
            />
          )))}
        </div>
      </div>
      <footer>Built with React + TypeScript + Vite | <a href="https://github.com/josedasilva11/pixel-art-maker" target="_blank">GitHub</a></footer>
    </div>
  );
}
