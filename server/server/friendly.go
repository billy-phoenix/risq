package server

import (
	"encoding/json"
	"log"
	"log/slog"
	"net/http"
	"server/database"
	"server/structs"
	"time"
)

// getFriendlyData handles the GET request to fetch friendly data
func (s *Server) getFriendlyData(w http.ResponseWriter, r *http.Request) {
	// Fetch data from the database
	data, err := database.GetFriendlyData(s.database)
	if err != nil {
		http.Error(w, "Failed to fetch friendly data", http.StatusInternalServerError)
		slog.Error("Error fetching friendly data", "err", err)
		return
	}

	// Set the response header for JSON
	w.Header().Set("Content-Type", "application/json")

	// Return the data as a JSON response
	if err := json.NewEncoder(w).Encode(data); err != nil {
		http.Error(w, "Failed to encode data as JSON", http.StatusInternalServerError)
		slog.Error("Error encoding JSON", "err", err)
	}
}

func (s *Server) friendlyDataWs(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println("Failed to upgrade connection:", err)
		return
	}
	defer func() {
		if err := conn.Close(); err != nil {
			log.Printf("failed to close conn: %v", err)
		}
	}()

	ticker := time.NewTicker(10 * time.Second)
	defer ticker.Stop()

	for range ticker.C {
		// Fetch fresh data or send any message
		data, err := database.GetFriendlyData(s.database)
		if err != nil {
			slog.Error("Error fetching friendly data", "err", err)
			return
		}

		// Send the data over WebSocket
		if err := conn.WriteJSON(data); err != nil {
			slog.Error("Error sending WebSocket data", "err", err)
			return
		}

		slog.Info("Sent friendly data over WebSocket")
	}
}

func (s *Server) newFriendlyPos(w http.ResponseWriter, r *http.Request) {
	var pos structs.Position

	if err := json.NewDecoder(r.Body).Decode(&pos); err != nil {
		http.Error(w, "Invalid JSON body", http.StatusBadRequest)
		slog.Error("Error decoding JSON", "err", err)
		return
	}

	data, err := database.NewFriendly(pos, s.database)
	if err != nil {
		http.Error(w, "Failed to add new friendly data", http.StatusInternalServerError)
		slog.Error("Error adding new friendly data", "err", err)
		return
	}

	w.Header().Set("Content-Type", "application/json")

	if err := json.NewEncoder(w).Encode(data); err != nil {
		http.Error(w, "Failed to encode data as JSON", http.StatusInternalServerError)
		slog.Error("Error encoding JSON", "err", err)
	}
}

func (s *Server) deleteFriendlyPos(w http.ResponseWriter, r *http.Request) {
	type ID struct {
		ID int `json:"id"`
	}

	var id ID
	if err := json.NewDecoder(r.Body).Decode(&id); err != nil {
		http.Error(w, "Invalid JSON body", http.StatusBadRequest)
		slog.Error("Error decoding JSON", "err", err)
		return
	}

	err := database.DeleteFriendly(id.ID, s.database)
	if err != nil {
		http.Error(w, "Failed to delete friendly data", http.StatusInternalServerError)
		slog.Error("Error deleting friendly data", "err", err)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	response := map[string]string{"status": "OK"}

	if err := json.NewEncoder(w).Encode(response); err != nil {
		http.Error(w, "Failed to encode data as JSON", http.StatusInternalServerError)
		slog.Error("Error encoding JSON", "err", err)
	}
}
