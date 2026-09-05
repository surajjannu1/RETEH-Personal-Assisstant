import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from apps.runtime.core.orchestrator.orchestrator import orchestrator

router = APIRouter(tags=["WebSocket"])

@router.websocket("/api/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    await websocket.send_json({
        "event": "connected",
        "message": "Connected to MJ Runtime WebSocket API"
    })

    try:
        while True:
            raw_data = await websocket.receive_text()
            try:
                data = json.loads(raw_data)
                action = data.get("action", "chat")
                session_id = data.get("session_id", "ws_session")
                message = data.get("message", "")

                if action == "ping":
                    await websocket.send_json({"event": "pong"})
                    continue

                if not message:
                    await websocket.send_json({"event": "error", "error": "Empty message"})
                    continue

                # Stream chat response over WebSocket
                await websocket.send_json({"event": "start", "session_id": session_id})
                async for chunk in orchestrator.process_chat_stream(
                    message=message,
                    session_id=session_id,
                    provider=data.get("provider"),
                    model=data.get("model")
                ):
                    await websocket.send_json({
                        "event": "chunk",
                        "content": chunk,
                        "session_id": session_id
                    })

                await websocket.send_json({"event": "end", "session_id": session_id})

            except json.JSONDecodeError:
                await websocket.send_json({"event": "error", "error": "Invalid JSON string"})

    except WebSocketDisconnect:
        pass
