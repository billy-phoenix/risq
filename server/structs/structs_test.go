package structs

import (
	"encoding/json"
	"testing"
)

func TestPositionMarshalJSON(t *testing.T) {
	pos := Position{Manpower: 100, Latitude: 51.5074, Longitude: -0.1278}

	data, err := json.Marshal(pos)
	if err != nil {
		t.Fatalf("expected no error marshaling, got %v", err)
	}

	var decoded Position
	if err := json.Unmarshal(data, &decoded); err != nil {
		t.Fatalf("expected no error unmarshaling, got %v", err)
	}

	if decoded != pos {
		t.Errorf("expected %+v, got %+v", pos, decoded)
	}
}

func TestPositionMarshalJSON_ZeroValues(t *testing.T) {
	pos := Position{}

	data, err := json.Marshal(pos)
	if err != nil {
		t.Fatalf("expected no error marshaling zero Position, got %v", err)
	}

	expected := `{"manpower":0,"latitude":0,"longitude":0}`
	if string(data) != expected {
		t.Errorf("expected %s, got %s", expected, string(data))
	}
}

func TestPositionUnmarshalJSON_Valid(t *testing.T) {
	tests := []struct {
		name     string
		input    string
		expected Position
	}{
		{
			name:     "positive coordinates",
			input:    `{"manpower":50,"latitude":40.7128,"longitude":-74.006}`,
			expected: Position{Manpower: 50, Latitude: 40.7128, Longitude: -74.006},
		},
		{
			name:     "zero values",
			input:    `{"manpower":0,"latitude":0,"longitude":0}`,
			expected: Position{Manpower: 0, Latitude: 0.0, Longitude: 0.0},
		},
		{
			name:     "negative latitude",
			input:    `{"manpower":200,"latitude":-33.8688,"longitude":151.2093}`,
			expected: Position{Manpower: 200, Latitude: -33.8688, Longitude: 151.2093},
		},
		{
			name:     "large manpower",
			input:    `{"manpower":999999,"latitude":1.0,"longitude":2.0}`,
			expected: Position{Manpower: 999999, Latitude: 1.0, Longitude: 2.0},
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			var pos Position
			if err := json.Unmarshal([]byte(tc.input), &pos); err != nil {
				t.Fatalf("expected no error, got %v", err)
			}
			if pos != tc.expected {
				t.Errorf("expected %+v, got %+v", tc.expected, pos)
			}
		})
	}
}

func TestPositionUnmarshalJSON_Invalid(t *testing.T) {
	tests := []struct {
		name  string
		input string
	}{
		{name: "not json", input: `not valid json`},
		{name: "wrong type manpower", input: `{"manpower":"abc","latitude":1.0,"longitude":2.0}`},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			var pos Position
			err := json.Unmarshal([]byte(tc.input), &pos)
			if err == nil {
				t.Error("expected error for invalid JSON, got nil")
			}
		})
	}
}

func TestPositionUnmarshalJSON_ExtraFields(t *testing.T) {
	input := `{"manpower":10,"latitude":1.5,"longitude":2.5,"extra":"ignored"}`
	var pos Position
	if err := json.Unmarshal([]byte(input), &pos); err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if pos.Manpower != 10 || pos.Latitude != 1.5 || pos.Longitude != 2.5 {
		t.Errorf("unexpected values: %+v", pos)
	}
}

func TestPositionUnmarshalJSON_MissingFields(t *testing.T) {
	input := `{"manpower":10}`
	var pos Position
	if err := json.Unmarshal([]byte(input), &pos); err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if pos.Manpower != 10 {
		t.Errorf("expected manpower 10, got %d", pos.Manpower)
	}
	if pos.Latitude != 0.0 {
		t.Errorf("expected latitude 0, got %f", pos.Latitude)
	}
	if pos.Longitude != 0.0 {
		t.Errorf("expected longitude 0, got %f", pos.Longitude)
	}
}

func TestPositionRoundTrip(t *testing.T) {
	original := Position{Manpower: 42, Latitude: -12.3456, Longitude: 78.9012}

	data, err := json.Marshal(original)
	if err != nil {
		t.Fatalf("marshal error: %v", err)
	}

	var decoded Position
	if err := json.Unmarshal(data, &decoded); err != nil {
		t.Fatalf("unmarshal error: %v", err)
	}

	if original != decoded {
		t.Errorf("round-trip failed: original=%+v, decoded=%+v", original, decoded)
	}
}
