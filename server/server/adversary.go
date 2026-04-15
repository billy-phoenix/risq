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
func (s *Server) getAdversaryData(w http.ResponseWriter, r *http.Request) {
	// Fetch data from the database
	data, err := database.GetAdversaryData(s.database)
	if err != nil {
		http.Error(w, "Failed to fetch adversary data", http.StatusInternalServerError)
		slog.Error("Error fetching adversary data", "err", err)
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

func (s *Server) adversaryDataWs(w http.ResponseWriter, r *http.Request) {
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
		data, err := database.GetAdversaryData(s.database)
		if err != nil {
			slog.Error("Error fetching adversary data", "err", err)
			return
		}

		// Send the data over WebSocket
		if err := conn.WriteJSON(data); err != nil {
			slog.Error("Error sending WebSocket data", "err", err)
			return
		}

		slog.Info("Sent adversary data over WebSocket")
	}
}

func (s *Server) newAdversaryPos(w http.ResponseWriter, r *http.Request) {
	var pos structs.Position

	if err := json.NewDecoder(r.Body).Decode(&pos); err != nil {
		http.Error(w, "Invalid JSON body", http.StatusBadRequest)
		slog.Error("Error decoding JSON", "err", err)
		return
	}

	data, err := database.NewAdversary(pos, s.database)
	if err != nil {
		http.Error(w, "Failed to add new adversary data", http.StatusInternalServerError)
		slog.Error("Error adding new adversary data", "err", err)
		return
	}

	w.Header().Set("Content-Type", "application/json")

	if err := json.NewEncoder(w).Encode(data); err != nil {
		http.Error(w, "Failed to encode data as JSON", http.StatusInternalServerError)
		slog.Error("Error encoding JSON", "err", err)
	}
}

func (s *Server) deleteAdversaryPos(w http.ResponseWriter, r *http.Request) {
	type ID struct {
		ID int `json:"id"`
	}

	var id ID
	if err := json.NewDecoder(r.Body).Decode(&id); err != nil {
		http.Error(w, "Invalid JSON body", http.StatusBadRequest)
		slog.Error("Error decoding JSON", "err", err)
		return
	}

	err := database.DeleteAdversary(id.ID, s.database)
	if err != nil {
		http.Error(w, "Failed to delete adversary data", http.StatusInternalServerError)
		slog.Error("Error deleting adversary data", "err", err)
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
