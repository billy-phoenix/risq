# Use the official Go image as a base image
FROM golang:1.25 AS builder

# Set the working directory inside the container
WORKDIR /app

# Copy the Go modules and install dependencies
COPY /server/go.mod /server/go.sum ./
RUN go mod download

# Copy the rest of the code into the container
COPY /server/ .

# Build the Go binary
# Build the Go binary for linux architecture
RUN GOOS=linux GOARCH=amd64 go build -o main .

# Start a new stage from a smaller image
FROM alpine:latest

# Install necessary libraries for running Go binary
RUN apk --no-cache add ca-certificates

# Set the working directory
WORKDIR /root/

# Copy the binary from the builder image
COPY --from=builder /app/main .

# Copy custom SSL certificates into the container
COPY /build/certs/server.crt /etc/ssl/certs/

# Expose the port your app will run on
EXPOSE 9002

# Command to run your Go binary when the container starts
CMD ["./main"]
