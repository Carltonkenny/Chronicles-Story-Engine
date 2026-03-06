FROM nginx:alpine

# Remove default nginx static assets
RUN rm -rf /usr/share/nginx/html/*

# Copy our frontend files to the nginx html directory
COPY . /usr/share/nginx/html

# Copy our custom nginx config for proxying /api
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 80 (internal to the container)
EXPOSE 80

# Start nginx in the foreground
CMD ["nginx", "-g", "daemon off;"]
