package database

import (
	"fmt"
	"server/structs"
	"testing"

	"github.com/DATA-DOG/go-sqlmock"
)

func TestGetAdversaryData_Success(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}

	rows := sqlmock.NewRows([]string{"id", "manpower", "latitude", "longitude"}).
		AddRow(1, 150, 55.7558, 37.6173).
		AddRow(2, 300, 39.9042, 116.4074)

	mock.ExpectQuery("SELECT \\* FROM adversary_data").WillReturnRows(rows)

	data, err := GetAdversaryData(db)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}

	if len(data) != 2 {
		t.Fatalf("expected 2 rows, got %d", len(data))
	}

	if data[0].ID != 1 || data[0].Manpower != 150 || data[0].Latitude != 55.7558 {
		t.Errorf("unexpected first row: %+v", data[0])
	}

	if data[1].ID != 2 || data[1].Manpower != 300 {
		t.Errorf("unexpected second row: %+v", data[1])
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestGetAdversaryData_Empty(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}

	rows := sqlmock.NewRows([]string{"id", "manpower", "latitude", "longitude"})
	mock.ExpectQuery("SELECT \\* FROM adversary_data").WillReturnRows(rows)

	data, err := GetAdversaryData(db)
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

func TestGetAdversaryData_QueryError(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}

	mock.ExpectQuery("SELECT \\* FROM adversary_data").
		WillReturnError(fmt.Errorf("query failed"))

	data, err := GetAdversaryData(db)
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

func TestNewAdversary_Success(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	pos := structs.Position{Manpower: 250, Latitude: 48.8566, Longitude: 2.3522}

	rows := sqlmock.NewRows([]string{"id"}).AddRow(10)
	mock.ExpectQuery("INSERT INTO adversary_data").
		WithArgs(pos.Manpower, pos.Latitude, pos.Longitude).
		WillReturnRows(rows)

	id, err := NewAdversary(pos, db)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if id != 10 {
		t.Errorf("expected id 10, got %d", id)
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestNewAdversary_InsertError(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	pos := structs.Position{Manpower: 250, Latitude: 48.8566, Longitude: 2.3522}

	mock.ExpectQuery("INSERT INTO adversary_data").
		WithArgs(pos.Manpower, pos.Latitude, pos.Longitude).
		WillReturnError(fmt.Errorf("insert failed"))

	id, err := NewAdversary(pos, db)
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

func TestDeleteAdversary_Success(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	mock.ExpectExec("DELETE FROM adversary_data WHERE id = \\$1").
		WithArgs(7).
		WillReturnResult(sqlmock.NewResult(0, 1))

	err = DeleteAdversary(7, db)
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestDeleteAdversary_Error(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	mock.ExpectExec("DELETE FROM adversary_data WHERE id = \\$1").
		WithArgs(99).
		WillReturnError(fmt.Errorf("delete failed"))

	err = DeleteAdversary(99, db)
	if err == nil {
		t.Error("expected error on delete failure, got nil")
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestAdversaryDataStruct(t *testing.T) {
	ad := AdversaryData{
		ID:        3,
		Manpower:  750,
		Latitude:  35.6762,
		Longitude: 139.6503,
	}

	if ad.ID != 3 {
		t.Errorf("expected ID 3, got %d", ad.ID)
	}
	if ad.Manpower != 750 {
		t.Errorf("expected Manpower 750, got %d", ad.Manpower)
	}
	if ad.Latitude != 35.6762 {
		t.Errorf("expected Latitude 35.6762, got %f", ad.Latitude)
	}
}
