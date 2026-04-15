package main

import (
	"log/slog"
	"os"
	"server/server"
)

func main() {
	// Create a new JSON handler that writes to stdout
	handler := slog.NewJSONHandler(os.Stdout, nil)

	// Set the new handler as the default
	slog.SetDefault(slog.New(handler))

	s, err := server.NewServer()
	if err != nil {
		slog.Error("Failed to start server", "err", err)
	}
	s.Start()
}
