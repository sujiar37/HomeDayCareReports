## 🐳 Build and Run Backend (Docker / Podman)

### Build the Image

Build the backend container image using either **Docker** or **Podman**:

```bash
# Docker
docker build -t HomeDayCareReports-backend .

# Podman
podman build -t HomeDayCareReports-backend .
```

## Create Database File
```bash
touch $(pwd)/daycare.db
```

## Run the Backend Container
```bash
# Docker
docker run \
  -p 3000:3000 \
  -v $(pwd)/daycare.db:/app/daycare.db \
  HomeDayCareReports-backend

# Podman
podman run \
  -p 3000:3000 \
  -v $(pwd)/daycare.db:/app/daycare.db \
  HomeDayCareReports-backend
```

## Access the Backend

```
http://<ip_address>:3000
```