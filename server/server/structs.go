package server

import (
	"database/sql"

	"github.com/gorilla/mux"
)

type Server struct {
	router   *mux.Router
	database *sql.DB
}
