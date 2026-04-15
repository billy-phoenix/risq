package server

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestHomeHandler_StatusOK(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/hello", nil)
	rr := httptest.NewRecorder()

	homeHandler(rr, req)

	if rr.Code != http.StatusOK {
		t.Errorf("expected status 200, got %d", rr.Code)
	}
}

func TestHomeHandler_ResponseBody(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/hello", nil)
	rr := httptest.NewRecorder()

	homeHandler(rr, req)

	expected := "Hello World, Mux server running on port 9002!\n"
	if rr.Body.String() != expected {
		t.Errorf("expected body '%s', got '%s'", expected, rr.Body.String())
	}
}

func TestRegisterEndpoints_RoutesExist(t *testing.T) {
	s, _ := newTestServer(t)
	s.registerEndpoints()

	routes := []struct {
		method string
		path   string
	}{
		{http.MethodGet, "/hello"},
		{http.MethodGet, "/friendly"},
		{http.MethodPost, "/friendly"},
		{http.MethodDelete, "/friendly"},
		{http.MethodGet, "/adversary"},
		{http.MethodPost, "/adversary"},
		{http.MethodDelete, "/adversary"},
		{http.MethodPost, "/auth/user"},
		{http.MethodPost, "/auth/logout"},
	}

	for _, rt := range routes {
		t.Run(rt.method+" "+rt.path, func(t *testing.T) {
			req := httptest.NewRequest(rt.method, rt.path, nil)
			rr := httptest.NewRecorder()
			s.router.ServeHTTP(rr, req)
			if rr.Code == http.StatusNotFound {
				t.Errorf("route %s %s returned 404 - not registered", rt.method, rt.path)
			}
		})
	}
}

func TestRegisterEndpoints_UnknownRoute(t *testing.T) {
	s, _ := newTestServer(t)
	s.registerEndpoints()

	req := httptest.NewRequest(http.MethodGet, "/nonexistent", nil)
	rr := httptest.NewRecorder()
	s.router.ServeHTTP(rr, req)

	if rr.Code != http.StatusNotFound {
		t.Errorf("expected 404 for unknown route, got %d", rr.Code)
	}
}

func TestRegisterEndpoints_WrongMethod(t *testing.T) {
	s, _ := newTestServer(t)
	s.registerEndpoints()

	req := httptest.NewRequest(http.MethodPost, "/hello", nil)
	rr := httptest.NewRecorder()
	s.router.ServeHTTP(rr, req)

	if rr.Code != http.StatusMethodNotAllowed {
		t.Errorf("expected 405 for wrong method, got %d", rr.Code)
	}
}
