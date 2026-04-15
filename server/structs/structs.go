package structs

type Position struct {
	Manpower  int     `json:"manpower"`
	Latitude  float64 `json:"latitude"`
	Longitude float64 `json:"longitude"`
}

type UsernameKeyType struct{}

var UsernameKey = UsernameKeyType{}
