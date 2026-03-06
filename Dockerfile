# Stage 1: Build the backend requirements
FROM python:3.11-slim as backend-builder

WORKDIR /app
COPY Chronicles-Engine/backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Stage 2: Final Image
FROM python:3.11-slim

# Install Nginx
RUN apt-get update && apt-get install -y nginx && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy Backend Code
COPY Chronicles-Engine/backend/ /app/backend/
RUN pip install --no-cache-dir -r /app/backend/requirements.txt

# Copy Frontend to Nginx directory
COPY Chronicles-Frontend/ /usr/share/nginx/html/
# Use our custom Nginx config
COPY Chronicles-Frontend/nginx.conf /etc/nginx/sites-available/default

# Create a startup script that waits for backend
RUN echo "#!/bin/bash\ncd /app/backend && uvicorn main:app --host 0.0.0.0 --port 2000 & \nsleep 5\nnginx -g 'daemon off;'" > /app/start.sh
RUN chmod +x /app/start.sh

# Expose Port 80 (The public port Render uses)
EXPOSE 80

# Start everything
CMD ["/app/start.sh"]
