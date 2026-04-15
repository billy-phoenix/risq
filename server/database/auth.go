package database

import (
	"database/sql"
	"fmt"
)

func ValidateUsername(username string, db *sql.DB) error {
	// Use parameterized query to avoid SQL injection
	query := "SELECT COUNT(*) FROM users WHERE username = $1"
	var count int

	// Execute the query
	err := db.QueryRow(query, username).Scan(&count)
	if err != nil {
		return fmt.Errorf("failed to execute query: %w", err)
	}

	// If count is not 1, username exists, hence invalid
	if count == 0 {
		return fmt.Errorf("username not valid: '%s'", username)
	}

	// No existing username found
	return nil
}

func ValidateKeyToUsername(username string, key string, db *sql.DB) (int, error) {
	query := `
		SELECT security_key_user_id
		FROM users
		WHERE username = $1 AND security_key_public_id = $2
	`

	var id int
	err := db.QueryRow(query, username, key).Scan(&id)
	if err != nil {
		if err == sql.ErrNoRows {
			return 0, fmt.Errorf("username and key pair not valid: '%s'", username)
		}
		return 0, fmt.Errorf("failed to execute query: %w", err)
	}

	return id, nil
}

func GetUserRole(username string, db *sql.DB) (string, error) {
	query := `
		SELECT r.name
		FROM user_roles ur
		JOIN roles r ON ur.role_id = r.id
		WHERE ur.username = $1
	`

	var role string
	err := db.QueryRow(query, username).Scan(&role)
	if err != nil {
		if err == sql.ErrNoRows {
			return "", fmt.Errorf("no role found for username: '%s'", username)
		}
		return "", fmt.Errorf("failed to execute query: %w", err)
	}

	return role, nil
}
