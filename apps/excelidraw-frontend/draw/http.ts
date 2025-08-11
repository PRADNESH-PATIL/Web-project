import { HTTP_BACKEND } from "@/config";
import axios from "axios";

export async function getExistingShapes(roomId: string) {
  try {
    const res = await axios.get(`${HTTP_BACKEND}/chats/${roomId}`);
    console.log("Backend response for /chats/:roomId", res.data);

    const messages = res.data?.messages ?? [];

    const shapes = messages.map((x: { message: string }) => {
      try {
        const messageData = JSON.parse(x.message);
        return messageData.shape;
      } catch (err) {
        console.warn("Invalid message JSON:", x.message);
        return null;
      }
    }).filter(Boolean); // remove any `null` from failed parsing

    return shapes;
  } catch (err) {
    console.error("Error in getExistingShapes:", err);
    return [];
  }
}
