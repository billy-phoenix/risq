FROM postgres:17-alpine

# Set default environment variables
ENV POSTGRES_DB=risq
ENV POSTGRES_USER=postgres
ENV POSTGRES_PASSWORD=password

# Copy custom SSL certificates into the container
COPY /build/certs/server.crt /etc/ssl/certs/
COPY /build/certs/server.key /etc/ssl/private/

# Copy the custom PostgreSQL configuration files
COPY /build/database/pg_hba.conf /etc/postgresql/pg_hba.conf
COPY /build/database/postgresql.conf /etc/postgresql/postgresql.conf

# Ensure proper permissions on PostgreSQL configuration files
RUN chown postgres:postgres /etc/postgresql/pg_hba.conf /etc/postgresql/postgresql.conf && \
    chmod 644 /etc/postgresql/pg_hba.conf /etc/postgresql/postgresql.conf

# Ensure proper permissions for SSL certificates and key
RUN chown postgres:postgres /etc/ssl/certs/server.crt /etc/ssl/private/server.key && \
    chmod 644 /etc/ssl/certs/server.crt && \
    chmod 600 /etc/ssl/private/server.key

# Copy the reload script to run after DB initialization
COPY /build/database/01_reload_pg_hba.sh /docker-entrypoint-initdb.d/01_reload_pg_hba.sh
RUN chmod +x /docker-entrypoint-initdb.d/01_reload_pg_hba.sh

# Copy any SQL or additional scripts for initialization
COPY database/ /docker-entrypoint-initdb.d/

# Expose PostgreSQL port
EXPOSE 5432
