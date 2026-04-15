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

func TestGetAdversaryData_Success(t *testing.T) {
	s, mock := newTestServer(t)

	rows := sqlmock.NewRows([]string{"id", "manpower", "latitude", "longitude"}).
		AddRow(1, 150, 55.7, 37.6).
		AddRow(2, 300, 39.9, 116.4)

	mock.ExpectQuery("SELECT \\* FROM adversary_data").WillReturnRows(rows)

	req := httptest.NewRequest(http.MethodGet, "/adversary", nil)
	rr := httptest.NewRecorder()

	s.getAdversaryData(rr, req)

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

func TestGetAdversaryData_DBError(t *testing.T) {
	s, mock := newTestServer(t)

	mock.ExpectQuery("SELECT \\* FROM adversary_data").
		WillReturnError(fmt.Errorf("db error"))

	req := httptest.NewRequest(http.MethodGet, "/adversary", nil)
	rr := httptest.NewRecorder()

	s.getAdversaryData(rr, req)

	if rr.Code != http.StatusInternalServerError {
		t.Errorf("expected status 500, got %d", rr.Code)
	}
}

func TestNewAdversaryPos_Success(t *testing.T) {
	s, mock := newTestServer(t)

	rows := sqlmock.NewRows([]string{"id"}).AddRow(12)
	mock.ExpectQuery("INSERT INTO adversary_data").
		WithArgs(250, 48.8, 2.35).
		WillReturnRows(rows)

	body := `{"manpower":250,"latitude":48.8,"longitude":2.35}`
	req := httptest.NewRequest(http.MethodPost, "/adversary", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()

	s.newAdversaryPos(rr, req)

	if rr.Code != http.StatusOK {
		t.Errorf("expected status 200, got %d. Body: %s", rr.Code, rr.Body.String())
	}
}

func TestNewAdversaryPos_InvalidBody(t *testing.T) {
	s, _ := newTestServer(t)

	req := httptest.NewRequest(http.MethodPost, "/adversary", strings.NewReader("bad json"))
	rr := httptest.NewRecorder()

	s.newAdversaryPos(rr, req)

	if rr.Code != http.StatusBadRequest {
		t.Errorf("expected status 400, got %d", rr.Code)
	}
}

func TestNewAdversaryPos_DBError(t *testing.T) {
	s, mock := newTestServer(t)

	mock.ExpectQuery("INSERT INTO adversary_data").
		WithArgs(250, 48.8, 2.35).
		WillReturnError(fmt.Errorf("insert error"))

	body := `{"manpower":250,"latitude":48.8,"longitude":2.35}`
	req := httptest.NewRequest(http.MethodPost, "/adversary", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()

	s.newAdversaryPos(rr, req)

	if rr.Code != http.StatusInternalServerError {
		t.Errorf("expected status 500, got %d", rr.Code)
	}
}

func TestDeleteAdversaryPos_Success(t *testing.T) {
	s, mock := newTestServer(t)

	mock.ExpectExec("DELETE FROM adversary_data WHERE id = \\$1").
		WithArgs(5).
		WillReturnResult(sqlmock.NewResult(0, 1))

	body := `{"id":5}`
	req := httptest.NewRequest(http.MethodDelete, "/adversary", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()

	s.deleteAdversaryPos(rr, req)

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

func TestDeleteAdversaryPos_InvalidBody(t *testing.T) {
	s, _ := newTestServer(t)

	req := httptest.NewRequest(http.MethodDelete, "/adversary", strings.NewReader("bad json"))
	rr := httptest.NewRecorder()

	s.deleteAdversaryPos(rr, req)

	if rr.Code != http.StatusBadRequest {
		t.Errorf("expected status 400, got %d", rr.Code)
	}
}

func TestDeleteAdversaryPos_DBError(t *testing.T) {
	s, mock := newTestServer(t)

	mock.ExpectExec("DELETE FROM adversary_data WHERE id = \\$1").
		WithArgs(5).
		WillReturnError(fmt.Errorf("delete error"))

	body := `{"id":5}`
	req := httptest.NewRequest(http.MethodDelete, "/adversary", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()

	s.deleteAdversaryPos(rr, req)

	if rr.Code != http.StatusInternalServerError {
		t.Errorf("expected status 500, got %d", rr.Code)
	}
}
