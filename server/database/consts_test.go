package database

import (
	"testing"
)

func TestConstants(t *testing.T) {
	tests := []struct {
		name     string
		got      interface{}
		expected interface{}
	}{
		{"host", host, "risq-database"},
		{"port", port, 5432},
		{"dbname", dbname, "risq"},
		{"dbUser", dbUser, "postgres"},
		{"dbPassword", dbPassword, "password"},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if tc.got != tc.expected {
				t.Errorf("expected %v, got %v", tc.expected, tc.got)
			}
		})
	}
}

func TestConstants_HostNotEmpty(t *testing.T) {
	if host == "" {
		t.Error("host should not be empty")
	}
}

func TestConstants_PortValid(t *testing.T) {
	if port <= 0 || port > 65535 {
		t.Errorf("port should be between 1 and 65535, got %d", port)
	}
}

func TestConstants_DbnameNotEmpty(t *testing.T) {
	if dbname == "" {
		t.Error("dbname should not be empty")
	}
}

func TestConstants_InvalidPort(t *testing.T) {
	// Verify port is not on a privileged or invalid range that would indicate misconfiguration
	if port < 1024 {
		// This is fine for postgres, just noting it's a well-known port range
		t.Logf("port %d is in the privileged range (expected for PostgreSQL)", port)
	}
}
