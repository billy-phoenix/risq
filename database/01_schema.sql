CREATE TABLE friendly_data (
    id SERIAL PRIMARY KEY,
    score NUMERIC,
    manpower INTEGER,
    latitude DECIMAL,
    longitude DECIMAL
);

CREATE TABLE adversary_data (
    id SERIAL PRIMARY KEY,
    manpower INTEGER,
    latitude DECIMAL,
    longitude DECIMAL
);

CREATE TABLE users (
    username TEXT PRIMARY KEY NOT NULL,
    security_key_user_id INTEGER NOT NULL,
    security_key_public_id CHAR(12) NOT NULL
);

CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL
);

CREATE TABLE user_roles (
    username TEXT NOT NULL,
    role_id INTEGER NOT NULL,
    PRIMARY KEY (username, role_id),
    FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
);