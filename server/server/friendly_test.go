package server

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/DATA-DOG/go-sqlmock"
)

func TestGetFriendlyData_Success(t *testing.T) {
	s, mock := newTestServer(t)

	rows := sqlmock.NewRows([]string{"id", "score", "manpower", "latitude", "longitude"}).
		AddRow(1, 0.5, 100, 51.5, -0.1).
		AddRow(2, 0.8, 200, 40.7, -74.0)

	mock.ExpectQuery("SELECT \\* FROM friendly_data").WillReturnRows(rows)

	req := httptest.NewRequest(http.MethodGet, "/friendly", nil)
	rr := httptest.NewRecorder()

	s.getFriendlyData(rr, req)

	if rr.Code != http.StatusOK {
		t.Errorf("expected status 200, got %d", rr.Code)
	}

	if rr.Header().Get("Content-Type") != "application/json" {
		t.Errorf("expected Content-Type application/json, got %s", rr.Header().Get("Content-Type"))
	}

	var data []map[string]interface{}
	if err := json.NewDecoder(rr.Body).Decode(&data); err != nil {
		t.Fatalf("failed to decode response: %v", err)
	}
	if len(data) != 2 {
		t.Errorf("expected 2 items, got %d", len(data))
	}
}

func TestGetFriendlyData_DBError(t *testing.T) {
	s, mock := newTestServer(t)

	mock.ExpectQuery("SELECT \\* FROM friendly_data").
		WillReturnError(fmt.Errorf("db error"))

	req := httptest.NewRequest(http.MethodGet, "/friendly", nil)
	rr := httptest.NewRecorder()

	s.getFriendlyData(rr, req)

	if rr.Code != http.StatusInternalServerError {
		t.Errorf("expected status 500, got %d", rr.Code)
	}
}

func TestNewFriendlyPos_Success(t *testing.T) {
	s, mock := newTestServer(t)

	rows := sqlmock.NewRows([]string{"id"}).AddRow(7)
	mock.ExpectQuery("INSERT INTO friendly_data").
		WithArgs(100, 51.5, -0.1).
		WillReturnRows(rows)

	body := `{"manpower":100,"latitude":51.5,"longitude":-0.1}`
	req := httptest.NewRequest(http.MethodPost, "/friendly", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()

	s.newFriendlyPos(rr, req)

	if rr.Code != http.StatusOK {
		t.Errorf("expected status 200, got %d. Body: %s", rr.Code, rr.Body.String())
	}
}

func TestNewFriendlyPos_InvalidBody(t *testing.T) {
	s, _ := newTestServer(t)

	req := httptest.NewRequest(http.MethodPost, "/friendly", strings.NewReader("not json"))
	rr := httptest.NewRecorder()

	s.newFriendlyPos(rr, req)

	if rr.Code != http.StatusBadRequest {
		t.Errorf("expected status 400, got %d", rr.Code)
	}
}

func TestNewFriendlyPos_DBError(t *testing.T) {
	s, mock := newTestServer(t)

	mock.ExpectQuery("INSERT INTO friendly_data").
		WithArgs(100, 51.5, -0.1).
		WillReturnError(fmt.Errorf("insert error"))

	body := `{"manpower":100,"latitude":51.5,"longitude":-0.1}`
	req := httptest.NewRequest(http.MethodPost, "/friendly", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()

	s.newFriendlyPos(rr, req)

	if rr.Code != http.StatusInternalServerError {
		t.Errorf("expected status 500, got %d", rr.Code)
	}
}

func TestDeleteFriendlyPos_Success(t *testing.T) {
	s, mock := newTestServer(t)

	mock.ExpectExec("DELETE FROM friendly_data WHERE id = \\$1").
		WithArgs(3).
		WillReturnResult(sqlmock.NewResult(0, 1))

	body := `{"id":3}`
	req := httptest.NewRequest(http.MethodDelete, "/friendly", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()

	s.deleteFriendlyPos(rr, req)

	if rr.Code != http.StatusOK {
		t.Errorf("expected status 200, got %d. Body: %s", rr.Code, rr.Body.String())
	}

	var resp map[string]string
	if err := json.NewDecoder(rr.Body).Decode(&resp); err != nil {
		t.Fatalf("failed to decode response: %v", err)
	}
	if resp["status"] != "OK" {
		t.Errorf("expected status OK, got %s", resp["status"])
	}
}

func TestDeleteFriendlyPos_InvalidBody(t *testing.T) {
	s, _ := newTestServer(t)

	req := httptest.NewRequest(http.MethodDelete, "/friendly", strings.NewReader("not json"))
	rr := httptest.NewRecorder()

	s.deleteFriendlyPos(rr, req)

	if rr.Code != http.StatusBadRequest {
		t.Errorf("expected status 400, got %d", rr.Code)
	}
}

func TestDeleteFriendlyPos_DBError(t *testing.T) {
	s, mock := newTestServer(t)

	mock.ExpectExec("DELETE FROM friendly_data WHERE id = \\$1").
		WithArgs(3).
		WillReturnError(fmt.Errorf("delete error"))

	body := `{"id":3}`
	req := httptest.NewRequest(http.MethodDelete, "/friendly", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()

	s.deleteFriendlyPos(rr, req)

	if rr.Code != http.StatusInternalServerError {
		t.Errorf("expected status 500, got %d", rr.Code)
	}
}
