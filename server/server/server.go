package server

import (
	"log/slog"
	"net/http"

	"server/database"
	api "server/http" // Use your actual module name if needed
)

// NewServer constructs and returns a new Server
func NewServer() (*Server, error) {
	db, err := database.Connect() // Get the database connection
	if err != nil {
		return nil, err // Return the error if the connection fails
	}

	return &Server{
		router:   api.NewRouter(), // Initialize the router
		database: db,              // Pass the database connection
	}, nil
}

// Start runs the HTTP server
func (s *Server) Start() {
	s.registerEndpoints()

	port := ":9002"

	// The jwtMiddleware must be applied before the logger to have the user in the logs
	s.router.Use(s.jwtMiddleware)
	s.router.Use(api.HttpLogging)

	slog.Info("Server starting", "port", port)
	if err := http.ListenAndServe(port, s.router); err != nil {
		slog.Error("Failed to start server", "err", err)
	}
}
