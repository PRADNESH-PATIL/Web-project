import { RoomCanvas } from "@/components/RoomCanvas";

export default async function CanvasPage({ params }: {
  params: {
    roomId: string;
  };
}) {
  const roomId = params.roomId; // ✅ no await needed

  return <RoomCanvas roomId={roomId} />;
}
