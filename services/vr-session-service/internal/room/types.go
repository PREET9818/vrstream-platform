package room

import (
	"time"
	"github.com/gorilla/websocket"
)

const StatusActive = "active"
const StatusEnded = "ended"

type Room struct {
	ID               string
	HostID           string
	VideoID          string
	Name             string
	Environment      string
	IsPublic         bool
	MaxParticipants  int
	ParticipantCount int
	IsPlaying        bool
	PlaybackPosition int
	Clients          map[string]*Client
	Status           string
	CreatedAt        time.Time
}

type RoomSummary struct {
	ID               string    `json:"id"`
	HostID           string    `json:"hostId"`
	VideoID          string    `json:"videoId"`
	Name             string    `json:"name"`
	ParticipantCount int       `json:"currentParticipants"`
	MaxParticipants  int       `json:"maxParticipants"`
	IsPlaying        bool      `json:"isPlaying"`
	Environment      string    `json:"environment"`
	CreatedAt        time.Time `json:"createdAt"`
}

type Client struct {
	Hub       *Hub
	Conn      *websocket.Conn
	Send      chan []byte
	RoomID    string
	UserID    string
	Username  string
	AvatarURL string
}

type Message struct {
	Type      string      `json:"type"`
	UserID    string      `json:"userId,omitempty"`
	Timestamp int64       `json:"timestamp"`
	Payload   interface{} `json:"payload,omitempty"`
}
