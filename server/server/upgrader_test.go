package server

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestUpgrader_CheckOriginAlwaysTrue(t *testing.T) {
	origins := []string{
		"http://localhost",
		"http://example.com",
		"https://evil.com",
		"",
	}

	for _, origin := range origins {
		t.Run(origin, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, "/ws", nil)
			if origin != "" {
				req.Header.Set("Origin", origin)
			}

			result := upgrader.CheckOrigin(req)
			if !result {
				t.Errorf("expected CheckOrigin to return true for origin '%s'", origin)
			}
		})
	}
}

func TestUpgrader_CheckOriginNilRequest(t *testing.T) {
	// CheckOrigin should handle a request with no headers
	req := httptest.NewRequest(http.MethodGet, "/ws", nil)
	result := upgrader.CheckOrigin(req)
	if !result {
		t.Error("expected CheckOrigin to return true for request with no Origin header")
	}
}
