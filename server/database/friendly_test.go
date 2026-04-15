package database

import (
	"fmt"
	"server/structs"
	"testing"

	"github.com/DATA-DOG/go-sqlmock"
)

func TestGetFriendlyData_Success(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	rows := sqlmock.NewRows([]string{"id", "score", "manpower", "latitude", "longitude"}).
		AddRow(1, 0.75, 100, 51.5074, -0.1278).
		AddRow(2, 0.50, 200, 40.7128, -74.006)

	mock.ExpectQuery("SELECT \\* FROM friendly_data").WillReturnRows(rows)

	data, err := GetFriendlyData(db)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}

	if len(data) != 2 {
		t.Fatalf("expected 2 rows, got %d", len(data))
	}

	if data[0].ID != 1 || data[0].Score != 0.75 || data[0].Manpower != 100 {
		t.Errorf("unexpected first row: %+v", data[0])
	}

	if data[1].ID != 2 || data[1].Manpower != 200 {
		t.Errorf("unexpected second row: %+v", data[1])
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestGetFriendlyData_Empty(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	rows := sqlmock.NewRows([]string{"id", "score", "manpower", "latitude", "longitude"})
	mock.ExpectQuery("SELECT \\* FROM friendly_data").WillReturnRows(rows)

	data, err := GetFriendlyData(db)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}

	if len(data) != 0 {
		t.Errorf("expected 0 rows, got %d", len(data))
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestGetFriendlyData_QueryError(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	mock.ExpectQuery("SELECT \\* FROM friendly_data").
		WillReturnError(fmt.Errorf("query failed"))

	data, err := GetFriendlyData(db)
	if err == nil {
		t.Error("expected error, got nil")
	}
	if data != nil {
		t.Errorf("expected nil data on error, got %+v", data)
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestNewFriendly_Success(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	pos := structs.Position{Manpower: 100, Latitude: 51.5, Longitude: -0.12}

	rows := sqlmock.NewRows([]string{"id"}).AddRow(5)
	mock.ExpectQuery("INSERT INTO friendly_data").
		WithArgs(pos.Manpower, pos.Latitude, pos.Longitude).
		WillReturnRows(rows)

	id, err := NewFriendly(pos, db)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if id != 5 {
		t.Errorf("expected id 5, got %d", id)
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestNewFriendly_InsertError(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	pos := structs.Position{Manpower: 100, Latitude: 51.5, Longitude: -0.12}

	mock.ExpectQuery("INSERT INTO friendly_data").
		WithArgs(pos.Manpower, pos.Latitude, pos.Longitude).
		WillReturnError(fmt.Errorf("insert failed"))

	id, err := NewFriendly(pos, db)
	if err == nil {
		t.Error("expected error, got nil")
	}
	if id != 0 {
		t.Errorf("expected id 0 on error, got %d", id)
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestDeleteFriendly_Success(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	mock.ExpectExec("DELETE FROM friendly_data WHERE id = \\$1").
		WithArgs(3).
		WillReturnResult(sqlmock.NewResult(0, 1))

	err = DeleteFriendly(3, db)
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestDeleteFriendly_Error(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	mock.ExpectExec("DELETE FROM friendly_data WHERE id = \\$1").
		WithArgs(99).
		WillReturnError(fmt.Errorf("delete failed"))

	err = DeleteFriendly(99, db)
	if err == nil {
		t.Error("expected error on delete failure, got nil")
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestFriendlyDataStruct(t *testing.T) {
	fd := FriendlyData{
		ID:        1,
		Score:     0.85,
		Manpower:  500,
		Latitude:  52.52,
		Longitude: 13.405,
	}

	if fd.ID != 1 {
		t.Errorf("expected ID 1, got %d", fd.ID)
	}
	if fd.Score != 0.85 {
		t.Errorf("expected Score 0.85, got %f", fd.Score)
	}
	if fd.Manpower != 500 {
		t.Errorf("expected Manpower 500, got %d", fd.Manpower)
	}
}
