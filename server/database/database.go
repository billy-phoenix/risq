package database

import (
	"database/sql"
	"fmt"
	"time"

	_ "github.com/lib/pq"
)

func Connect() (*sql.DB, error) {
	psqlInfo := fmt.Sprintf("host=%s port=%d dbname=%s user=%s password=%s sslmode=require",
		host, port, dbname, dbUser, dbPassword)

	var db *sql.DB
	var err error

	// Retry logic: attempt to connect 5 times, with a 5-second delay between attempts
	for i := 0; i < 5; i++ {
		// Try to open the connection
		db, err = sql.Open("postgres", psqlInfo)
		if err != nil {
			return nil, fmt.Errorf("failed to open the database: %w", err)
		}

		// Try to ping the database to see if it's available
		err = db.Ping()
		if err == nil {
			// Successfully connected and pinged the database
			return db, nil
		}

		// If ping fails, close the connection and retry after a delay
		defer func() { _ = db.Close() }()
		fmt.Printf("Connection attempt %d failed: %v. Retrying in 5 seconds...\n", i+1, err)
		time.Sleep(5 * time.Second)
	}

	// If we exhausted all retries and still failed to connect
	return nil, fmt.Errorf("failed to connect to the database after 5 attempts: %v", err)
}
