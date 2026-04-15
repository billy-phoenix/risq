package database

import (
	"fmt"
	"testing"

	"github.com/DATA-DOG/go-sqlmock"
)

func TestValidateUsername_Success(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	rows := sqlmock.NewRows([]string{"count"}).AddRow(1)
	mock.ExpectQuery("SELECT COUNT\\(\\*\\) FROM users WHERE username = \\$1").
		WithArgs("validuser").
		WillReturnRows(rows)

	err = ValidateUsername("validuser", db)
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestValidateUsername_NotFound(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	rows := sqlmock.NewRows([]string{"count"}).AddRow(0)
	mock.ExpectQuery("SELECT COUNT\\(\\*\\) FROM users WHERE username = \\$1").
		WithArgs("unknownuser").
		WillReturnRows(rows)

	err = ValidateUsername("unknownuser", db)
	if err == nil {
		t.Error("expected error for unknown user, got nil")
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestValidateUsername_QueryError(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	mock.ExpectQuery("SELECT COUNT\\(\\*\\) FROM users WHERE username = \\$1").
		WithArgs("user").
		WillReturnError(fmt.Errorf("database error"))

	err = ValidateUsername("user", db)
	if err == nil {
		t.Error("expected error on query failure, got nil")
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestValidateKeyToUsername_Success(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	rows := sqlmock.NewRows([]string{"security_key_user_id"}).AddRow(42)
	mock.ExpectQuery("SELECT security_key_user_id FROM users").
		WithArgs("validuser", "key123456789").
		WillReturnRows(rows)

	id, err := ValidateKeyToUsername("validuser", "key123456789", db)
	if err != nil {
		t.Errorf("expected no error, got %v", err)
	}
	if id != 42 {
		t.Errorf("expected id 42, got %d", id)
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestValidateKeyToUsername_NotFound(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	rows := sqlmock.NewRows([]string{"security_key_user_id"})
	mock.ExpectQuery("SELECT security_key_user_id FROM users").
		WithArgs("unknownuser", "badkey").
		WillReturnRows(rows)

	id, err := ValidateKeyToUsername("unknownuser", "badkey", db)
	if err == nil {
		t.Error("expected error for missing user/key pair, got nil")
	}
	if id != 0 {
		t.Errorf("expected id 0, got %d", id)
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}

func TestValidateKeyToUsername_QueryError(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("failed to create sqlmock: %v", err)
	}
	defer func() { _ = db.Close() }()

	mock.ExpectQuery("SELECT security_key_user_id FROM users").
		WithArgs("user", "key").
		WillReturnError(fmt.Errorf("connection lost"))

	id, err := ValidateKeyToUsername("user", "key", db)
	if err == nil {
		t.Error("expected error on query failure, got nil")
	}
	if id != 0 {
		t.Errorf("expected id 0, got %d", id)
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Errorf("unmet expectations: %v", err)
	}
}
