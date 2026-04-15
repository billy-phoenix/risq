# Use the official Playwright image as the base
FROM mcr.microsoft.com/playwright:v1.59.1-noble

# Set the working directory inside the container
WORKDIR /app

# Copy the Playwright test scripts into the container
COPY ./playwright/ /app/

# Install Playwright and the @playwright/test package
RUN npm install playwright @playwright/test

# Run Playwright tests when the container starts
CMD ["npx", "playwright", "test"]