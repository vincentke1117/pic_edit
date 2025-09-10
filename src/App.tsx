import { useEffect, useRef } from 'react';
import { Canvas, Image, Textbox } from 'fabric';
import { useProjectStore } from './store';
import './App.css';

function App() {
  const { canvasWidth, canvasHeight } = useProjectStore();
  const canvasEl = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = useRef<Canvas | null>(null);

  useEffect(() => {
    if (!canvasEl.current) return;
    const canvas = new Canvas(canvasEl.current, {
      width: canvasWidth,
      height: canvasHeight,
    });
    canvasRef.current = canvas;
    return () => {
      canvas.dispose();
    };
  }, [canvasWidth, canvasHeight]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      Image.fromURL(reader.result as string).then((img) => {
        canvasRef.current?.add(img);
        canvasRef.current?.renderAll();
      });
    };
    reader.readAsDataURL(file);
  };

  const handleAddText = () => {
    const textbox = new Textbox('你好，世界！', {
      left: 50,
      top: 50,
      fontSize: 48,
    });
    canvasRef.current?.add(textbox);
    canvasRef.current?.setActiveObject(textbox);
    canvasRef.current?.renderAll();
  };

  return (
    <div className="app">
      <div className="toolbar">
        <input type="file" accept="image/*" onChange={handleImageUpload} />
        <button onClick={handleAddText}>Add Text</button>
      </div>
      <canvas ref={canvasEl} />
    </div>
  );
}

export default App;
