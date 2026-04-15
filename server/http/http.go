package api

import (
	"github.com/gorilla/mux"
)

// NewRouter creates a new mux.Router and registers all routes
func NewRouter() *mux.Router {
	router := mux.NewRouter()
	return router
}
