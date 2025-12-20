import { Hand, Pen, MousePointer2, Square, Circle, ALargeSmall, Minus, Eraser } from "lucide-react"
import { useActionStore } from "../store/action.store"
import type { ActionType } from "../store/action.store";

export default function ToolDraw(){
    const { currentAction, setAction } = useActionStore();

    const handleClick = (action: ActionType) => {
        if (currentAction) return;
        setAction(action);
    }
    
    return (
        <>
        <div className="flex bg-neutral-800 w-120 h-14 p-1 justify-around rounded-lg text-white">
            
            <button 
                className="p-4 rounded-lg flex items-center justify-center"
                onClick={() => handleClick('draw')}
            >
                <Hand size={20}/> 
            </button>
            
            <button 
                className=" p-4 rounded-lg flex items-center justify-center"
                // onClick={() => handleClick('draw')}
            >
                <MousePointer2 size={20}/> 
            </button>
            
            <button 
                className=" p-4 rounded-lg flex items-center justify-center"
                // onClick={() => handleClick('draw')}
            >
                <Pen size={20}/> 
            </button>

            <button
                className=" p-4 rounded-lg flex items-center justify-center"
                onClick={() => handleClick('square')}
            >
                <Square size={20}/> 
            </button>

            <button
                className=" p-4 rounded-lg flex items-center justify-center"
                // onClick={() => handleClick('draw')}
            >
                <Minus size={20}/> 
            </button>

            <button 
                className=" p-4 rounded-lg flex items-center justify-center"
                // onClick={() => handleClick('draw')}
            >
                <Circle size={20}/> 
            </button>

            <button
                className=" p-4 rounded-lg flex items-center justify-center"
                // onClick={() => handleClick('draw')}
            >
                <ALargeSmall size={20}/> 
            </button>

            <button 
                className=" p-4 rounded-lg flex items-center justify-center"
                // onClick={() => handleClick('draw')}
            >
                <Eraser size={20}/> 
            </button>

        </div>
        </>
    )
}