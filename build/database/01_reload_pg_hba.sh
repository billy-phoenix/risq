#!/bin/bash
# Reload PostgreSQL config to apply SSL and custom pg_hba.conf

echo "Enabling SSL..."

# Ensure postgresql.conf is readable by the postgres user
chown postgres:postgres /var/lib/postgresql/data/postgresql.conf /var/lib/postgresql/data/pg_hba.conf
chmod 644 /var/lib/postgresql/data/postgresql.conf
chmod 644 /var/lib/postgresql/data/pg_hba.conf

# Copy the custom pg_hba.conf and postgresql.conf into the data directory
cp /etc/postgresql/pg_hba.conf /var/lib/postgresql/data/pg_hba.conf
cp /etc/postgresql/postgresql.conf /var/lib/postgresql/data/postgresql.conf

# Reload PostgreSQL configuration to apply the changes
# Only reload if the database is running
if pg_ctl status -D /var/lib/postgresql/data > /dev/null 2>&1; then
    echo "Reloading PostgreSQL configuration..."
    pg_ctl reload -D /var/lib/postgresql/data
else
    echo "PostgreSQL not running yet, skipping reload..."
fi
