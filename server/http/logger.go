package api

import (
	"log/slog"
	"net/http"
	"server/structs"
	"time"
)

// HttpLogging logs every request using slog
func HttpLogging(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		duration := time.Since(start)

		username, ok := r.Context().Value(structs.UsernameKey).(string)

		if !ok {
			slog.Error("Error retrieving username from context", "username", username)
			username = "unknown"
		}

		slog.Info("Request",
			"method", r.Method,
			"path", r.URL.Path,
			"remote", r.RemoteAddr,
			"duration", duration.String(),
			"user", username,
		)
	})
}
