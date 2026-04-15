package server

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/golang-jwt/jwt/v4"
)

func TestGenerateJWT_Success(t *testing.T) {
	token, err := generateJWT("testuser")
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if token == "" {
		t.Error("expected non-empty token")
	}
}

func TestGenerateJWT_ContainsUsername(t *testing.T) {
	tokenString, err := generateJWT("myuser")
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}

	parsed, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		return jwtSecretKey, nil
	})
	if err != nil {
		t.Fatalf("failed to parse token: %v", err)
	}

	claims, ok := parsed.Claims.(jwt.MapClaims)
	if !ok {
		t.Fatal("expected MapClaims")
	}

	username, ok := claims["username"].(string)
	if !ok || username != "myuser" {
		t.Errorf("expected username 'myuser', got '%s'", username)
	}
}

func TestGenerateJWT_HasExpiration(t *testing.T) {
	tokenString, err := generateJWT("user")
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}

	parsed, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		return jwtSecretKey, nil
	})
	if err != nil {
		t.Fatalf("failed to parse token: %v", err)
	}

	claims := parsed.Claims.(jwt.MapClaims)
	exp, ok := claims["exp"].(float64)
	if !ok {
		t.Fatal("expected exp claim")
	}

	expTime := time.Unix(int64(exp), 0)
	// Expiration should be ~24 hours from now
	if expTime.Before(time.Now().Add(23 * time.Hour)) {
		t.Error("token expiration is too soon")
	}
	if expTime.After(time.Now().Add(25 * time.Hour)) {
		t.Error("token expiration is too far in the future")
	}
}

func TestGenerateJWT_UsesHS256(t *testing.T) {
	tokenString, err := generateJWT("user")
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}

	parsed, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return jwtSecretKey, nil
	})
	if err != nil {
		t.Fatalf("failed to parse token: %v", err)
	}

	if !parsed.Valid {
		t.Error("expected valid token")
	}
}

func TestGenerateJWT_DifferentUsersGetDifferentTokens(t *testing.T) {
	token1, _ := generateJWT("user1")
	token2, _ := generateJWT("user2")

	if token1 == token2 {
		t.Error("expected different tokens for different users")
	}
}

func TestJwtMiddleware_SkipsAuthEndpoints(t *testing.T) {
	paths := []string{"/auth/user", "/auth/token"}

	for _, path := range paths {
		t.Run(path, func(t *testing.T) {
			s, _ := newTestServer(t)

			called := false
			next := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				called = true
				w.WriteHeader(http.StatusOK)
			})

			handler := s.jwtMiddleware(next)

			req := httptest.NewRequest(http.MethodPost, path, nil)
			rr := httptest.NewRecorder()

			handler.ServeHTTP(rr, req)

			if !called {
				t.Errorf("expected next handler to be called for %s", path)
			}
		})
	}
}

func TestJwtMiddleware_RejectsNoToken(t *testing.T) {
	s, _ := newTestServer(t)

	called := false
	next := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		called = true
	})

	handler := s.jwtMiddleware(next)

	req := httptest.NewRequest(http.MethodGet, "/friendly", nil)
	rr := httptest.NewRecorder()

	handler.ServeHTTP(rr, req)

	if called {
		t.Error("expected next handler NOT to be called without token")
	}
	if rr.Code != http.StatusUnauthorized {
		t.Errorf("expected status 401, got %d", rr.Code)
	}
}

func TestJwtMiddleware_AcceptsBearerToken(t *testing.T) {
	s, mock := newTestServer(t)

	// EXPECT the role lookup query triggered by checkUserRole
	mock.ExpectQuery(`SELECT r.name`).
		WithArgs("testuser").
		WillReturnRows(sqlmock.NewRows([]string{"name"}).AddRow("editor"))

	tokenStr, err := generateJWT("testuser")
	if err != nil {
		t.Fatalf("failed to generate JWT: %v", err)
	}

	called := false
	next := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		called = true
		w.WriteHeader(http.StatusOK)
	})

	handler := s.jwtMiddleware(next)

	req := httptest.NewRequest(http.MethodGet, "/friendly", nil)
	req.Header.Set("Authorization", "Bearer "+tokenStr)
	rr := httptest.NewRecorder()

	handler.ServeHTTP(rr, req)

	if !called {
		t.Error("expected next handler to be called with valid bearer token")
	}

	if rr.Code != http.StatusOK {
		t.Errorf("expected status 200, got %d", rr.Code)
	}

	// ensure all expectations met
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestJwtMiddleware_RejectsInvalidBearerFormat(t *testing.T) {
	s, _ := newTestServer(t)

	called := false
	next := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		called = true
	})

	handler := s.jwtMiddleware(next)

	req := httptest.NewRequest(http.MethodGet, "/friendly", nil)
	req.Header.Set("Authorization", "InvalidFormat")
	rr := httptest.NewRecorder()

	handler.ServeHTTP(rr, req)

	if called {
		t.Error("expected next handler NOT to be called with invalid auth format")
	}
	if rr.Code != http.StatusUnauthorized {
		t.Errorf("expected status 401, got %d", rr.Code)
	}
}

func TestJwtMiddleware_RejectsExpiredToken(t *testing.T) {
	s, _ := newTestServer(t)

	token := jwt.New(jwt.SigningMethodHS256)
	claims := token.Claims.(jwt.MapClaims)
	claims["username"] = "testuser"
	claims["exp"] = time.Now().Add(-1 * time.Hour).Unix()
	tokenStr, _ := token.SignedString(jwtSecretKey)

	called := false
	next := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		called = true
	})

	handler := s.jwtMiddleware(next)

	req := httptest.NewRequest(http.MethodGet, "/friendly", nil)
	req.Header.Set("Authorization", "Bearer "+tokenStr)
	rr := httptest.NewRecorder()

	handler.ServeHTTP(rr, req)

	if called {
		t.Error("expected next handler NOT to be called with expired token")
	}
	if rr.Code != http.StatusUnauthorized {
		t.Errorf("expected status 401, got %d", rr.Code)
	}
}
