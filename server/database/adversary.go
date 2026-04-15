package database

import (
	"database/sql"
	"fmt"
	"log"
	"server/structs"
)

// FriendlyData represents the data structure that corresponds to the 'friendly_data' table in the database
type AdversaryData struct {
	ID        int     `json:"id"`
	Manpower  int     `json:"manpower"`  // INTEGER type
	Latitude  float64 `json:"latitude"`  // DECIMAL type (represented as float64)
	Longitude float64 `json:"longitude"` // DECIMAL type (represented as float64)
}

// GetFriendlyData queries the database for friendly data
func GetAdversaryData(db *sql.DB) ([]AdversaryData, error) {
	query := "SELECT * FROM adversary_data"
	rows, err := db.Query(query)
	if err != nil {
		return nil, fmt.Errorf("failed to execute query: %w", err)
	}
	defer func() {
		if err := rows.Close(); err != nil {
			log.Printf("failed to close rows: %v", err)
		}
	}()

	var data []AdversaryData
	for rows.Next() {
		var fd AdversaryData
		if err := rows.Scan(&fd.ID, &fd.Manpower, &fd.Latitude, &fd.Longitude); err != nil {
			return nil, fmt.Errorf("failed to scan row: %w", err)
		}
		data = append(data, fd)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("error during rows iteration: %w", err)
	}

	return data, nil
}

func NewAdversary(newFriendly structs.Position, db *sql.DB) (int, error) {
	query := `INSERT INTO adversary_data (manpower, latitude, longitude) 
	          VALUES ($1, $2, $3) RETURNING id`

	var id int

	err := db.QueryRow(query, newFriendly.Manpower, newFriendly.Latitude, newFriendly.Longitude).Scan(&id)
	if err != nil {
		return 0, fmt.Errorf("failed to insert position: %w", err)
	}

	return id, nil
}

func DeleteAdversary(id int, db *sql.DB) error {
	query := `DELETE FROM adversary_data WHERE id = $1`

	_, err := db.Exec(query, id)
	if err != nil {
		return fmt.Errorf("failed to delete friendly: %w", err)
	}

	return nil
}
