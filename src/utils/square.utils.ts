import { useEffect, useRef } from 'react';

export function useSquareDraw(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  enabled: boolean
) {
  const isDrawing = useRef(false);
  const startPoint = useRef<{ x: number; y: number } | null>(null);
  if(!enabled) return null

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = 'white';
    ctx.lineWidth = 1;

    const getCoords = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
    };

    const startDraw = (event: MouseEvent) => {
      isDrawing.current = true;
      startPoint.current = getCoords(event);
    };

    const stopDraw = (event: MouseEvent) => {
      if (!isDrawing.current || !startPoint.current) return;

      const { x: startX, y: startY } = startPoint.current;
      const { x: endX, y: endY } = getCoords(event);

      const size = Math.min(
        Math.abs(endX - startX),
        Math.abs(endY - startY)
      );

      ctx.strokeRect(startX, startY, size, size);

      isDrawing.current = false;
      startPoint.current = null;
    };

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mouseup', stopDraw);
    canvas.addEventListener('mouseleave', stopDraw);

    return () => {
      canvas.removeEventListener('mousedown', startDraw);
      canvas.removeEventListener('mouseup', stopDraw);
      canvas.removeEventListener('mouseleave', stopDraw);
    };
  }, [canvasRef]);
}
