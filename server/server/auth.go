package server

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"log/slog"
	"net/http"
	"server/database"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v4"
)

func (s *Server) validateUser(w http.ResponseWriter, r *http.Request) {
	type Req struct {
		Username string `json:"name"`
		Key      string `json:"key"`
	}

	var req Req
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid Authentication Body", http.StatusBadRequest)
		slog.Error("Error decoding token", "err", err)
		return
	}

	err := database.ValidateUsername(req.Username, s.database)
	if err != nil {
		http.Error(w, "Failed to validate user", http.StatusInternalServerError)
		slog.Error("Error validating username", "err", err)
		return
	}

	id, err := database.ValidateKeyToUsername(req.Username, req.Key[:12], s.database)

	if err != nil {
		http.Error(w, "Failed to validate user", http.StatusInternalServerError)
		slog.Error("Error validating username", "err", err)
		return
	}

	err = validateKeyWithYubico(id, req.Key)

	if err != nil {
		http.Error(w, "Failed to validate user", http.StatusInternalServerError)
		slog.Error("Error validating Yubikey with Yubico server", "err", err)
		return
	}

	token, err := generateJWT(req.Username)

	if err != nil {
		http.Error(w, "Failed to generate JWT", http.StatusInternalServerError)
		slog.Error("Error generating JWT", "err", err)
		return
	}

	http.SetCookie(w, &http.Cookie{
		Name:     "token",
		Value:    token,
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
		Path:     "/",
		MaxAge:   int(time.Now().Add(time.Hour*24).Unix() - time.Now().Unix()),
	})

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)

	// Optional: send success response (without token in body)
	response := map[string]string{
		"message": "Logged in successfully",
	}

	if err := json.NewEncoder(w).Encode(response); err != nil {
		http.Error(w, "Failed to write response", http.StatusInternalServerError)
		slog.Error("Error writing response", "err", err)
	} else {
		slog.Info("User logged in successfully", "username", req.Username)
	}
}

func validateKeyWithYubico(id int, key string) error {
	// generate nonce (16 random bytes, hex-encoded)
	nonceBytes := make([]byte, 16)
	if _, err := rand.Read(nonceBytes); err != nil {
		return fmt.Errorf("failed to generate nonce: %w", err)
	}
	nonce := hex.EncodeToString(nonceBytes)

	// build request URL
	url := fmt.Sprintf(
		"http://yubico/wsapi/2.0/verify?id=%d&nonce=%s&otp=%s",
		id,
		nonce,
		key,
	)

	// HTTP client with timeout
	client := &http.Client{
		Timeout: 10 * time.Second,
	}

	resp, err := client.Get(url)
	if err != nil {
		return fmt.Errorf("request failed: %w", err)
	}
	defer func() {
		if err := resp.Body.Close(); err != nil {
			log.Printf("failed to close response body: %v", err)
		}
	}()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return fmt.Errorf("failed to read response: %w", err)
	}

	// parse key=value response
	lines := strings.Split(string(body), "\n")
	values := make(map[string]string)

	for _, line := range lines {
		line = strings.TrimSpace(line)
		if line == "" {
			continue
		}
		parts := strings.SplitN(line, "=", 2)
		if len(parts) == 2 {
			values[parts[0]] = parts[1]
		}
	}

	status, ok := values["status"]
	if !ok {
		return errors.New("missing status in response")
	}

	if status != "OK" {
		return fmt.Errorf("yubico validation failed: %s", status)
	}

	return nil
}

func (s *Server) logoutUser(w http.ResponseWriter, r *http.Request) {
	http.SetCookie(w, &http.Cookie{
		Name:     "token",
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
		MaxAge:   -1,
	})

	w.WriteHeader(http.StatusOK)

	if err := json.NewEncoder(w).Encode(json.NewEncoder(w).Encode(map[string]string{
		"message": "Logged out successfully",
	})); err != nil {
		http.Error(w, "Failed to write response", http.StatusInternalServerError)
		slog.Error("Error writing response", "err", err)
	}
}

func (s *Server) getUserRole(w http.ResponseWriter, r *http.Request) {
	var tokenString string

	// 1. Check cookie
	if cookie, err := r.Cookie("token"); err == nil {
		tokenString = cookie.Value
	}

	// 2. Check Authorization: Bearer header
	if tokenString == "" {
		if authHeader := r.Header.Get("Authorization"); strings.HasPrefix(authHeader, "Bearer ") {
			tokenString = strings.TrimPrefix(authHeader, "Bearer ")
		}
	}

	// 3. Check query parameter
	if tokenString == "" {
		tokenString = r.URL.Query().Get("token")
	}

	if tokenString == "" {
		slog.Warn("Token cookie missing", "request", r)
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return jwtSecretKey, nil
	})

	if err != nil {
		http.Error(w, "Invalid or Expired Token", http.StatusUnauthorized)
		slog.Error("Error parsing token", "err", err)
		return
	}

	if claims, ok := token.Claims.(jwt.MapClaims); ok && token.Valid {
		username, ok := claims["username"].(string)
		if !ok {
			http.Error(w, "Invalid token claims", http.StatusBadRequest)
			return
		}

		role, err := database.GetUserRole(username, s.database)
		if err != nil {
			http.Error(w, "Failed to get user role", http.StatusInternalServerError)
			slog.Error("Error getting user role", "err", err)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)

		response := map[string]string{
			"role": role,
		}

		if err := json.NewEncoder(w).Encode(response); err != nil {
			http.Error(w, "Failed to write response", http.StatusInternalServerError)
			slog.Error("Error writing response", "err", err)
		}
		return
	}
}
