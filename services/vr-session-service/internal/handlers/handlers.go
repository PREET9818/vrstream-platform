package handlers

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/gorilla/mux"
	"github.com/gorilla/websocket"
	"github.com/vrstream/vr-session-service/internal/room"
)

// Hub wraps room.Hub for handlers
type Hub struct {
	Hub *room.Hub
}

func NewHub() *Hub {
	h := room.NewHub()
	return &Hub{Hub: h}
}

func (h *Hub) GetRoom(id string) (*room.Room, bool) {
	return h.Hub.GetRoom(id)
}

var upgrader = websocket.Upgrader{
	ReadBufferSize:  4096,
	WriteBufferSize: 4096,
	CheckOrigin:     func(r *http.Request) bool { return true },
}

func HealthHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"status": "ok", "service": "vr-session-service"})
}

func ListRoomsHandler(hub *Hub) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		rooms := hub.Hub.ListPublicRooms()
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{"success": true, "data": map[string]interface{}{"rooms": rooms, "meta": map[string]interface{}{}}})
	}
}

func CreateRoomHandler(hub *Hub) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			HostID          string `json:"hostId"`
			VideoID         string `json:"videoId"`
			Name            string `json:"name"`
			Environment     string `json:"environment"`
			IsPublic        bool   `json:"isPublic"`
			MaxParticipants int    `json:"maxParticipants"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			http.Error(w, `{"success":false,"error":{"code":"INVALID_BODY","message":"Invalid request body"}}`, http.StatusBadRequest)
			return
		}
		if body.MaxParticipants <= 0 { body.MaxParticipants = 20 }
		if body.Environment == "" { body.Environment = "luxury-cinema" }
		room := hub.Hub.CreateRoom(body.HostID, body.HostID, body.VideoID, body.Name, body.Environment, body.IsPublic, body.MaxParticipants)
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusCreated)
		json.NewEncoder(w).Encode(map[string]interface{}{"success": true, "data": room})
	}
}

func GetRoomHandler(hub *Hub) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		vars := mux.Vars(r)
		room, ok := hub.Hub.GetRoom(vars["roomId"])
		if !ok {
			http.Error(w, `{"success":false,"error":{"code":"NOT_FOUND","message":"Room not found"}}`, http.StatusNotFound)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{"success": true, "data": room})
	}
}

func GetParticipantsHandler(hub *Hub) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		vars := mux.Vars(r)
		room, ok := hub.Hub.GetRoom(vars["roomId"])
		if !ok {
			http.Error(w, `{"success":false,"error":{"code":"NOT_FOUND","message":"Room not found"}}`, http.StatusNotFound)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{"success": true, "data": map[string]interface{}{"participants": room.Clients, "count": room.ParticipantCount}})
	}
}

func JoinRoomHandler(hub *Hub) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		vars := mux.Vars(r)
		roomData, ok := hub.Hub.GetRoom(vars["roomId"])
		if !ok {
			http.Error(w, `{"success":false,"error":{"code":"NOT_FOUND","message":"Room not found"}}`, http.StatusNotFound)
			return
		}
		if roomData.Status != "active" {
			http.Error(w, `{"success":false,"error":{"code":"ROOM_ENDED","message":"Room ended"}}`, http.StatusGone)
			return
		}
		if roomData.ParticipantCount >= roomData.MaxParticipants {
			http.Error(w, `{"success":false,"error":{"code":"ROOM_FULL","message":"Room full"}}`, http.StatusConflict)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{"success": true, "data": map[string]string{"roomId": roomData.ID, "status": "ready_to_connect"}})
	}
}

func LeaveRoomHandler(hub *Hub) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusNoContent)
	}
}

func WebSocketHandler(hub *Hub) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		vars := mux.Vars(r)
		roomID := vars["roomId"]
		userID := r.URL.Query().Get("userId")
		username := r.URL.Query().Get("username")
		avatarURL := r.URL.Query().Get("avatarUrl")
		if userID == "" { http.Error(w, "userId required", http.StatusBadRequest); return }
		roomData, ok := hub.Hub.GetRoom(roomID)
		if !ok { http.Error(w, "Room not found", http.StatusNotFound); return }
		if roomData.ParticipantCount >= roomData.MaxParticipants { http.Error(w, "Room full", http.StatusConflict); return }
		conn, err := upgrader.Upgrade(w, r, nil)
		if err != nil { return }
		client := &room.Client{ Hub: hub.Hub, Conn: conn, Send: make(chan []byte, 512), RoomID: roomID, UserID: userID, Username: username, AvatarURL: avatarURL }
		hub.Hub.Register <- client
		go writePump(client)
		go readPump(client, hub)
	}
}

const (
	writeWait  = 10 * time.Second
	pongWait   = 60 * time.Second
	pingPeriod = (pongWait * 9) / 10
	maxMsgSize = 65536
)

func readPump(client *room.Client, hub *Hub) {
	defer func() { hub.Hub.Unregister <- client; client.Conn.Close() }()
	client.Conn.SetReadLimit(maxMsgSize)
	client.Conn.SetReadDeadline(time.Now().Add(pongWait))
	client.Conn.SetPongHandler(func(string) error { client.Conn.SetReadDeadline(time.Now().Add(pongWait)); return nil })
	for {
		_, data, err := client.Conn.ReadMessage()
		if err != nil { break }
		var msg room.Message
		if err := json.Unmarshal(data, &msg); err != nil { continue }
		msg.Timestamp = time.Now().UnixMilli()
		hub.Hub.HandleMessage(client, msg)
	}
}

func writePump(client *room.Client) {
	ticker := time.NewTicker(pingPeriod)
	defer func() { ticker.Stop(); client.Conn.Close() }()
	for {
		select {
		case message, ok := <-client.Send:
			client.Conn.SetWriteDeadline(time.Now().Add(writeWait))
			if !ok { client.Conn.WriteMessage(websocket.CloseMessage, []byte{}); return }
			w, err := client.Conn.NextWriter(websocket.TextMessage)
			if err != nil { return }
			w.Write(message)
			n := len(client.Send)
			for i := 0; i < n; i++ { w.Write([]byte("\n")); w.Write(<-client.Send) }
			if err := w.Close(); err != nil { return }
		case <-ticker.C:
			client.Conn.SetWriteDeadline(time.Now().Add(writeWait))
			if err := client.Conn.WriteMessage(websocket.PingMessage, nil); err != nil { return }
		}
	}
}
