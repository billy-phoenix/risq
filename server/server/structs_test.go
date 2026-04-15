package server

import (
	"testing"

	api "server/http"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/gorilla/mux"
)

// newTestServer creates a Server with a mocked database for testing
func newTestServer(t *testing.T) (*Server, sqlmock.Sqlmock) {
	t.Helper()
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer t.Cleanup(func() { _ = db.Close() })

	return &Server{
		router:   api.NewRouter(),
		database: db,
	}, mock
}

func TestServerStruct_HasRouter(t *testing.T) {
	s := &Server{
		router: mux.NewRouter(),
	}
	if s.router == nil {
		t.Error("expected non-nil router")
	}
}

func TestServerStruct_HasDatabase(t *testing.T) {
	db, _, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	s := &Server{
		database: db,
	}
	if s.database == nil {
		t.Error("expected non-nil database")
	}
}
