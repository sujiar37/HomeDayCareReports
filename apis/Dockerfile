# Use lightweight Node image
FROM node:20-alpine


# Set timezone to EST/EDT
ENV TZ=America/New_York

# Install tzdata so the system knows the timezone
RUN apk add --no-cache tzdata \
    && cp /usr/share/zoneinfo/America/New_York /etc/localtime \
    && echo "America/New_York" > /etc/timezone \
    && apk del tzdata

# Set working directory
WORKDIR /app

# Copy package.json and tsconfig.json
COPY package.json tsconfig.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY src ./src

# Compile TypeScript to JavaScript
RUN npx tsc

# Expose port
EXPOSE 3000

# Run compiled JS
CMD ["node", "dist/server.js"]