package server

import (
	"fmt"
	"log"
	"log/slog"
	"net/http"
	"server/database"
)

// registerRoutes adds all the routes to the router
func (s *Server) registerEndpoints() {
	s.router.HandleFunc("/hello", homeHandler).Methods("GET")

	s.router.HandleFunc("/friendly", s.getFriendlyData).Methods("GET")
	s.router.HandleFunc("/friendly/ws", s.friendlyDataWs).Methods("GET")
	s.router.HandleFunc("/friendly", s.newFriendlyPos).Methods("POST")
	s.router.HandleFunc("/friendly", s.deleteFriendlyPos).Methods("DELETE")

	s.router.HandleFunc("/adversary", s.getAdversaryData).Methods("GET")
	s.router.HandleFunc("/adversary/ws", s.adversaryDataWs).Methods("GET")
	s.router.HandleFunc("/adversary", s.newAdversaryPos).Methods("POST")
	s.router.HandleFunc("/adversary", s.deleteAdversaryPos).Methods("DELETE")

	s.router.HandleFunc("/auth/user", s.validateUser).Methods("POST")
	s.router.HandleFunc("/auth/logout", s.logoutUser).Methods("POST")
	s.router.HandleFunc("/auth/role", s.getUserRole).Methods("GET")
}

// homeHandler is the handler for the root path
func homeHandler(w http.ResponseWriter, r *http.Request) {
	if _, err := fmt.Fprintln(w, "Hello World, Mux server running on port 9002!"); err != nil {
		log.Printf("failed to write response: %v", err)
	}
}

func (s *Server) checkUserRole(username, method, path string) bool {
	type Endpoint struct {
		Method       string
		AllowedRoles []string
	}

	endpoints := map[string][]Endpoint{
		"/hello": {
			{Method: "GET", AllowedRoles: []string{"viewer", "editor", "admin"}},
		},
		"/friendly": {
			{Method: "GET", AllowedRoles: []string{"viewer", "editor", "admin"}},
			{Method: "POST", AllowedRoles: []string{"editor", "admin"}},
			{Method: "DELETE", AllowedRoles: []string{"editor", "admin"}},
		},
		"/friendly/ws": {
			{Method: "GET", AllowedRoles: []string{"viewer", "editor", "admin"}},
		},
		"/adversary": {
			{Method: "GET", AllowedRoles: []string{"viewer", "editor", "admin"}},
			{Method: "POST", AllowedRoles: []string{"editor", "admin"}},
			{Method: "DELETE", AllowedRoles: []string{"editor", "admin"}},
		},
		"/adversary/ws": {
			{Method: "GET", AllowedRoles: []string{"viewer", "editor", "admin"}},
		},
	}

	if role, err := database.GetUserRole(username, s.database); err != nil {
		slog.Error("Error getting user role", "err", err)
		return false
	} else {
		if endpointList, exists := endpoints[path]; exists {
			for _, endpoint := range endpointList {
				if endpoint.Method == method {
					for _, allowedRole := range endpoint.AllowedRoles {
						if role == allowedRole {
							return true
						}
					}
				}
			}
		}
	}

	return false
}
