import { useEffect, useRef } from "react";
import { useCanvasDraw } from "../utils/draw.utils";
import { useActionStore } from "../store/action.store"
import { useSquareDraw } from "../utils/square.utils";


export default function Canvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { currentAction } = useActionStore();
  useCanvasDraw(canvasRef, currentAction === 'draw');
  useSquareDraw(canvasRef, currentAction === 'square');
  

  return (
    <canvas
      ref={canvasRef}
      width={4000}
      height={4000}
      className="bg-neutral-900"
    />
  );
}
