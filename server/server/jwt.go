package server

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"server/structs"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v4"
)

var jwtSecretKey = []byte("k7F9wQ2pZt3H8mR4bV6cN1yX0sLqE5u")

func generateJWT(username string) (string, error) {
	token := jwt.New(jwt.SigningMethodHS256)

	claims := token.Claims.(jwt.MapClaims)
	claims["username"] = username
	claims["exp"] = time.Now().Add(time.Hour * 24).Unix()

	tokenString, err := token.SignedString(jwtSecretKey)
	if err != nil {
		slog.Error("Error signing JWT", "err", err, "user", username)
		return "", err
	}

	return tokenString, nil
}

func (s *Server) jwtMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {

		switch r.URL.Path {
		case "/auth/user", "/auth/token", "/auth/logout", "/auth/role":
			next.ServeHTTP(w, r)
			return
		}

		var tokenString string
		c, err := r.Cookie("token")
		if err != nil {
			authHeader := r.Header.Get("Authorization")
			if authHeader == "" {
				http.Error(w, "Unauthorized", http.StatusUnauthorized)
				slog.Error("No token or auth header", "user", "unknown")
				return
			}

			parts := strings.Split(authHeader, " ")
			if len(parts) != 2 || parts[0] != "Bearer" {
				http.Error(w, "Unauthorized", http.StatusUnauthorized)
				slog.Error("Invalid auth header", "user", "unknown")
				return
			}
			tokenString = parts[1]
		} else {
			tokenString = c.Value
		}

		token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
			}
			return jwtSecretKey, nil
		})

		if err != nil {
			http.Error(w, "Invalid or Expired Token", http.StatusUnauthorized)
			slog.Error("Error parsing token", "err", err, "user", "unknown")
			return
		}

		if claims, ok := token.Claims.(jwt.MapClaims); ok && token.Valid {
			username, ok := claims["username"].(string)
			if !ok {
				http.Error(w, "Invalid token claims", http.StatusBadRequest)
				slog.Error("Username not found in token claims", "user", "unknown")
				return
			}

			ctx := context.WithValue(r.Context(), structs.UsernameKey, username)

			r = r.WithContext(ctx)

			// check user has correct role for endpoint
			if !s.checkUserRole(username, r.Method, r.URL.Path) {
				http.Error(w, "User not Authorised for Endpoint", http.StatusForbidden)
				return
			}

			next.ServeHTTP(w, r)
		} else {
			http.Error(w, "Invalid token", http.StatusUnauthorized)
			slog.Error("Invalid token", "err", err, "user", "unknown")
		}
	})
}
