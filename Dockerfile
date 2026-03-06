# Final stage only for lean production
FROM python:3.11-slim

# Install Nginx
RUN apt-get update && apt-get install -y nginx && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy Backend Code
COPY Chronicles-Engine/backend/ /app/backend/
RUN pip install --no-cache-dir -r /app/backend/requirements.txt

# Copy Frontend
COPY Chronicles-Frontend/ /usr/share/nginx/html/
# Use local script and config
COPY Chronicles-Frontend/nginx.conf /etc/nginx/conf.d/default.conf
# Ensure the default site is not blocking our config
RUN rm -f /etc/nginx/sites-enabled/default

# Copy and set permissions for startup script
COPY render_start.sh /app/start.sh
RUN chmod +x /app/start.sh

# Fix Windows line endings in script if necessary
RUN sed -i 's/\r$//' /app/start.sh

# Expose Port 80 (The public port Render uses)
EXPOSE 80

# Use startup script that handles both processes
CMD ["/app/start.sh"]
