# Use  Python image "trixie"
FROM python:trixie

# Update apt package list and install required system dependencies
RUN apt-get update -y \
    && apt-get install -y python3-dev libsasl2-dev libldap2-dev libssl-dev libsnmp-dev

# Copy custom SSL certificates into the container
COPY /build/certs/server.crt /etc/ssl/certs/
COPY /build/certs/server.key /etc/ssl/private/

# Set the working directory in the container
WORKDIR /app

# Copy the requirements file to the container
COPY /build/ai/reqs.txt requirements.txt

# Install Python dependencies listed in requirements.txt
RUN pip install -r requirements.txt

# Copy the Python application file into the container
COPY /python/*.py .

# Run the Python script when the container starts
# Keep the container running after the script execution by using `tail -f /dev/null`
CMD ["sh", "-c", "python app.py && tail -f /dev/null"]
