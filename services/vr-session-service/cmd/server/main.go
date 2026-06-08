package main

import (
	"log"
	"net/http"
	"os"

	"github.com/gorilla/mux"
	"github.com/rs/cors"
	"github.com/vrstream/vr-session-service/internal/handlers"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" { port = "3007" }

	hub := handlers.NewHub()
	go hub.Hub.Run()

	r := mux.NewRouter()
	r.HandleFunc("/health", handlers.HealthHandler).Methods("GET")
	r.HandleFunc("/vr-rooms", handlers.ListRoomsHandler(hub)).Methods("GET")
	r.HandleFunc("/vr-rooms", handlers.CreateRoomHandler(hub)).Methods("POST")
	r.HandleFunc("/vr-rooms/{roomId}", handlers.GetRoomHandler(hub)).Methods("GET")
	r.HandleFunc("/vr-rooms/{roomId}/join", handlers.JoinRoomHandler(hub)).Methods("POST")
	r.HandleFunc("/vr-rooms/{roomId}/leave", handlers.LeaveRoomHandler(hub)).Methods("POST")
	r.HandleFunc("/vr-rooms/{roomId}/participants", handlers.GetParticipantsHandler(hub)).Methods("GET")
	r.HandleFunc("/vr-rooms/{roomId}/ws", handlers.WebSocketHandler(hub))

	origins := os.Getenv("ALLOWED_ORIGINS")
	if origins == "" { origins = "http://localhost:3000" }

	c := cors.New(cors.Options{
		AllowedOrigins:   []string{origins},
		AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Authorization", "Content-Type"},
		AllowCredentials: true,
	})

	log.Printf("VR Session Service starting on :%s", port)
	if err := http.ListenAndServe(":"+port, c.Handler(r)); err != nil {
		log.Fatal(err)
	}
}
