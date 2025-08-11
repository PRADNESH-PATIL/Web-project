import { Tool } from "@/components/Canvas";
import { getExistingShapes } from "./http";

type Shape = {
    type: "rect";
    x: number;
    y: number;
    width: number;
    height: number;
} | {
    type: "circle";
    centerX: number;
    centerY: number;
    radius: number;
} | {
    type: "pencil";
    startX: number;
    startY: number;
    endX: number;
    endY: number;
}

export class Game {

    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;
    private existingShapes: Shape[]
    private roomId: string;
    private clicked: boolean;
    private startX = 0;
    private startY = 0;
    private selectedTool: Tool = "circle";

    socket: WebSocket; // This WebSocket instance is passed from outside

    constructor(canvas: HTMLCanvasElement, roomId: string, socket: WebSocket) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d")!;
        this.existingShapes = [];
        this.roomId = roomId;
        this.socket = socket;
        this.clicked = false;
        this.init();
        this.initHandlers();
        this.initMouseHandlers();
    }

    destroy() {
        this.canvas.removeEventListener("mousedown", this.mouseDownHandler);
        this.canvas.removeEventListener("mouseup", this.mouseUpHandler);
        this.canvas.removeEventListener("mousemove", this.mouseMoveHandler);

        // It's good practice to also close the WebSocket when the game is destroyed
        // if this Game class is responsible for its lifecycle.
        // However, given the socket is passed in, ensure the caller handles
        // its closure if it's shared across components.
        // If this Game class is the primary consumer, uncomment:
        // if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        //     this.socket.close();
        // }
    }

    setTool(tool: "circle" | "pencil" | "rect") {
        this.selectedTool = tool;
    }

    async init() {
        this.existingShapes = await getExistingShapes(this.roomId);
        console.log(this.existingShapes);
        this.clearCanvas();
    }

    initHandlers() {
        this.socket.onmessage = (event) => {
            const message = JSON.parse(event.data);

            if (message.type == "chat") {
                const parsedShape = JSON.parse(message.message);
                this.existingShapes.push(parsedShape.shape);
                this.clearCanvas();
            }
        };

        // Add WebSocket close and error handlers for better debugging and resilience
        this.socket.onclose = (event) => {
            console.log("WebSocket closed:", event.code, event.reason);
            // You might want to implement reconnection logic here or
            // notify the user that the connection was lost.
            // For example: `alert("Connection lost! Please refresh.");`
        };

        this.socket.onerror = (error) => {
            console.error("WebSocket error:", error);
            // This often precedes a `close` event, but it's good to log
        };
    }

    clearCanvas() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.fillStyle = "rgba(0, 0, 0)";
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.existingShapes.map((shape) => {
            if (shape.type === "rect") {
                this.ctx.strokeStyle = "rgba(255, 255, 255)";
                this.ctx.strokeRect(shape.x, shape.y, shape.width, shape.height);
            } else if (shape.type === "circle") {
                console.log(shape);
                this.ctx.beginPath();
                this.ctx.arc(shape.centerX, shape.centerY, Math.abs(shape.radius), 0, Math.PI * 2);
                this.ctx.stroke();
                this.ctx.closePath();
            }
        });
    }

    mouseDownHandler = (e: MouseEvent) => { // Add type for e
        this.clicked = true;
        this.startX = e.clientX;
        this.startY = e.clientY;
    }

    mouseUpHandler = (e: MouseEvent) => { // Add type for e
        this.clicked = false;
        const width = e.clientX - this.startX;
        const height = e.clientY - this.startY;

        const selectedTool = this.selectedTool;
        let shape: Shape | null = null;
        if (selectedTool === "rect") {
            shape = {
                type: "rect",
                x: this.startX,
                y: this.startY,
                height,
                width
            };
        } else if (selectedTool === "circle") {
            const radius = Math.max(Math.abs(width), Math.abs(height)) / 2; // Use Math.abs for radius
            shape = {
                type: "circle",
                radius: radius,
                centerX: this.startX + (width / 2), // Center X correctly
                centerY: this.startY + (height / 2), // Center Y correctly
            };
        }

        if (!shape) {
            return;
        }

        this.existingShapes.push(shape);

        // --- FIX STARTS HERE ---
        // Check if the WebSocket is OPEN before sending
        if (this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify({
                type: "chat",
                message: JSON.stringify({
                    shape
                }),
                roomId: this.roomId
            }));
        } else {
            console.warn("WebSocket is not open. Cannot send shape:", shape);
            // Optionally, you could queue the message to be sent when the socket reopens,
            // or inform the user that their action wasn't synced.
        }
        // --- FIX ENDS HERE ---
    }

    mouseMoveHandler = (e: MouseEvent) => { // Add type for e
        if (this.clicked) {
            const width = e.clientX - this.startX;
            const height = e.clientY - this.startY;
            this.clearCanvas();
            this.ctx.strokeStyle = "rgba(255, 255, 255)";
            const selectedTool = this.selectedTool;
            // console.log(selectedTool); // This can be noisy, consider removing
            if (selectedTool === "rect") {
                this.ctx.strokeRect(this.startX, this.startY, width, height);
            } else if (selectedTool === "circle") {
                // Ensure radius calculation is robust for drawing
                const radius = Math.max(Math.abs(width), Math.abs(height)) / 2;
                const centerX = this.startX + (width / 2); // Adjust center for drawing
                const centerY = this.startY + (height / 2); // Adjust center for drawing
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY, Math.abs(radius), 0, Math.PI * 2);
                this.ctx.stroke();
                this.ctx.closePath();
            }
        }
    }

    initMouseHandlers() {
        this.canvas.addEventListener("mousedown", this.mouseDownHandler);
        this.canvas.addEventListener("mouseup", this.mouseUpHandler);
        this.canvas.addEventListener("mousemove", this.mouseMoveHandler);
    }
}