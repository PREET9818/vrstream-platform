package room

import (
	"encoding/json"
	"fmt"
	"log"
	"sync"
	"time"
)

type Hub struct {
	mu         sync.RWMutex
	rooms      map[string]*Room
	Register   chan *Client
	Unregister chan *Client
}

func NewHub() *Hub {
	return &Hub{
		rooms:      make(map[string]*Room),
		Register:   make(chan *Client, 256),
		Unregister: make(chan *Client, 256),
	}
}

func (h *Hub) Run() {
	ticker := time.NewTicker(60 * time.Second)
	defer ticker.Stop()
	for {
		select {
		case client := <-h.Register:
			h.mu.Lock()
			room, ok := h.rooms[client.RoomID]
			if !ok {
				h.mu.Unlock()
				client.Conn.Close()
				continue
			}
			room.Clients[client.UserID] = client
			room.ParticipantCount++
			h.mu.Unlock()
			h.BroadcastToRoom(client.RoomID, Message{Type: "USER_JOINED", UserID: client.UserID, Timestamp: time.Now().UnixMilli(), Payload: map[string]interface{}{"userId": client.UserID, "username": client.Username, "avatarUrl": client.AvatarURL}}, client.UserID)
			h.mu.RLock()
			if room, ok := h.rooms[client.RoomID]; ok {
				participants := make([]map[string]interface{}, 0)
				for _, c := range room.Clients {
					participants = append(participants, map[string]interface{}{"userId": c.UserID, "username": c.Username, "avatarUrl": c.AvatarURL})
				}
				stateMsg, _ := json.Marshal(Message{Type: "ROOM_STATE", Timestamp: time.Now().UnixMilli(), Payload: map[string]interface{}{"roomId": room.ID, "videoId": room.VideoID, "environment": room.Environment, "isPlaying": room.IsPlaying, "positionSeconds": room.PlaybackPosition, "participants": participants}})
				select { case client.Send <- stateMsg: default: }
			}
			h.mu.RUnlock()
		case client := <-h.Unregister:
			h.mu.Lock()
			if room, ok := h.rooms[client.RoomID]; ok {
				if _, exists := room.Clients[client.UserID]; exists {
					delete(room.Clients, client.UserID)
					room.ParticipantCount--
					close(client.Send)
					if client.UserID == room.HostID && room.ParticipantCount == 0 {
						room.Status = StatusEnded
					}
				}
			}
			h.mu.Unlock()
			h.BroadcastToRoom(client.RoomID, Message{Type: "USER_LEFT", UserID: client.UserID, Timestamp: time.Now().UnixMilli(), Payload: map[string]interface{}{"userId": client.UserID}}, "")
		case <-ticker.C:
			h.mu.Lock()
			for id, room := range h.rooms {
				if room.ParticipantCount == 0 && time.Since(room.CreatedAt) > time.Hour {
					delete(h.rooms, id)
					log.Printf("Cleaned up room %s", id)
				}
			}
			h.mu.Unlock()
		}
	}
}

func (h *Hub) CreateRoom(hostID, hostUsername, videoID, name, environment string, isPublic bool, maxParticipants int) *Room {
	r := &Room{
		ID: generateID(), HostID: hostID, VideoID: videoID, Name: name,
		Environment: environment, IsPublic: isPublic, MaxParticipants: maxParticipants,
		Clients: make(map[string]*Client), Status: StatusActive, CreatedAt: time.Now(),
	}
	h.mu.Lock()
	h.rooms[r.ID] = r
	h.mu.Unlock()
	return r
}

func (h *Hub) GetRoom(roomID string) (*Room, bool) {
	h.mu.RLock()
	defer h.mu.RUnlock()
	r, ok := h.rooms[roomID]
	return r, ok
}

func (h *Hub) ListPublicRooms() []RoomSummary {
	h.mu.RLock()
	defer h.mu.RUnlock()
	out := make([]RoomSummary, 0)
	for _, r := range h.rooms {
		if r.IsPublic && r.Status == StatusActive {
			out = append(out, RoomSummary{ID: r.ID, HostID: r.HostID, VideoID: r.VideoID, Name: r.Name, ParticipantCount: r.ParticipantCount, MaxParticipants: r.MaxParticipants, IsPlaying: r.IsPlaying, Environment: r.Environment, CreatedAt: r.CreatedAt})
		}
	}
	return out
}

func (h *Hub) BroadcastToRoom(roomID string, msg Message, excludeUserID string) {
	data, err := json.Marshal(msg)
	if err != nil { return }
	h.mu.RLock()
	defer h.mu.RUnlock()
	room, ok := h.rooms[roomID]
	if !ok { return }
	for userID, client := range room.Clients {
		if userID == excludeUserID { continue }
		select { case client.Send <- data: default: }
	}
}

func (h *Hub) SendToUser(roomID, userID string, msg Message) {
	data, err := json.Marshal(msg)
	if err != nil { return }
	h.mu.RLock()
	defer h.mu.RUnlock()
	if room, ok := h.rooms[roomID]; ok {
		if client, ok := room.Clients[userID]; ok {
			select { case client.Send <- data: default: }
		}
	}
}

func (h *Hub) HandleMessage(client *Client, msg Message) {
	switch msg.Type {
	case "AVATAR_MOVE":
		h.BroadcastToRoom(client.RoomID, Message{Type: "AVATAR_STATE", UserID: client.UserID, Timestamp: msg.Timestamp, Payload: msg.Payload}, client.UserID)
	case "SYNC_VIDEO":
		h.mu.RLock()
		room, ok := h.rooms[client.RoomID]
		isHost := ok && room.HostID == client.UserID
		h.mu.RUnlock()
		if !isHost { return }
		if payload, ok := msg.Payload.(map[string]interface{}); ok {
			h.mu.Lock()
			if room, ok := h.rooms[client.RoomID]; ok {
				if pos, ok := payload["positionSeconds"].(float64); ok { room.PlaybackPosition = int(pos) }
				if playing, ok := payload["isPlaying"].(bool); ok { room.IsPlaying = playing }
			}
			h.mu.Unlock()
		}
		h.BroadcastToRoom(client.RoomID, msg, client.UserID)
	case "REACTION":
		h.BroadcastToRoom(client.RoomID, Message{Type: "REACTION", UserID: client.UserID, Timestamp: msg.Timestamp, Payload: msg.Payload}, "")
	case "CHAT":
		h.BroadcastToRoom(client.RoomID, Message{Type: "CHAT", UserID: client.UserID, Timestamp: msg.Timestamp, Payload: map[string]interface{}{"userId": client.UserID, "username": client.Username, "message": msg.Payload, "time": time.Now().Unix()}}, "")
	case "VOICE_OFFER", "VOICE_ANSWER", "ICE_CANDIDATE":
		if payload, ok := msg.Payload.(map[string]interface{}); ok {
			if targetID, ok := payload["targetUserId"].(string); ok {
				h.SendToUser(client.RoomID, targetID, Message{Type: msg.Type, UserID: client.UserID, Timestamp: msg.Timestamp, Payload: msg.Payload})
			}
		}
	case "PING":
		data, _ := json.Marshal(Message{Type: "PONG", Timestamp: time.Now().UnixMilli()})
		select { case client.Send <- data: default: }
	}
}

func generateID() string {
	return fmt.Sprintf("%x", time.Now().UnixNano())
}
