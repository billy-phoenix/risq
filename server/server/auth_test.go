package server

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/DATA-DOG/go-sqlmock"
)

func TestValidateUser_InvalidBody(t *testing.T) {
	s, _ := newTestServer(t)

	req := httptest.NewRequest(http.MethodPost, "/auth/user", strings.NewReader("not json"))
	rr := httptest.NewRecorder()

	s.validateUser(rr, req)

	if rr.Code != http.StatusBadRequest {
		t.Errorf("expected status 400, got %d", rr.Code)
	}
}

func TestValidateUser_UsernameNotFound(t *testing.T) {
	s, mock := newTestServer(t)

	// ValidateUsername will return count=0 -> error
	rows := sqlmock.NewRows([]string{"count"}).AddRow(0)
	mock.ExpectQuery("SELECT COUNT\\(\\*\\) FROM users WHERE username = \\$1").
		WithArgs("baduser").
		WillReturnRows(rows)

	body := `{"name":"baduser","key":"abcdefghijklmnop1234567890abcdefghijklmnop12345"}`
	req := httptest.NewRequest(http.MethodPost, "/auth/user", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()

	s.validateUser(rr, req)

	if rr.Code != http.StatusInternalServerError {
		t.Errorf("expected status 500, got %d", rr.Code)
	}
}

func TestValidateUser_KeyNotMatching(t *testing.T) {
	s, mock := newTestServer(t)

	// ValidateUsername succeeds
	countRows := sqlmock.NewRows([]string{"count"}).AddRow(1)
	mock.ExpectQuery("SELECT COUNT\\(\\*\\) FROM users WHERE username = \\$1").
		WithArgs("testuser").
		WillReturnRows(countRows)

	// ValidateKeyToUsername fails (no rows)
	keyRows := sqlmock.NewRows([]string{"security_key_user_id"})
	mock.ExpectQuery("SELECT security_key_user_id FROM users").
		WithArgs("testuser", "abcdefghijkl").
		WillReturnRows(keyRows)

	body := `{"name":"testuser","key":"abcdefghijklmnop1234567890abcdefghijklmnop12345"}`
	req := httptest.NewRequest(http.MethodPost, "/auth/user", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()

	s.validateUser(rr, req)

	if rr.Code != http.StatusInternalServerError {
		t.Errorf("expected status 500, got %d", rr.Code)
	}
}

func TestValidateUser_EmptyBody(t *testing.T) {
	s, _ := newTestServer(t)

	req := httptest.NewRequest(http.MethodPost, "/auth/user", strings.NewReader(""))
	rr := httptest.NewRecorder()

	s.validateUser(rr, req)

	if rr.Code != http.StatusBadRequest {
		t.Errorf("expected status 400, got %d", rr.Code)
	}
}
