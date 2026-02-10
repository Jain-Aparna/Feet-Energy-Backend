## Quick Start

### Prerequisites
- Docker and Docker Compose installed
- No other services running on ports 3000 and 5432

### Setup and Run

1. Clone the repository:
```bash
git clone <your-repo-url>
cd fleet-energy-ingestion
```

2. Start the application:
```bash
docker-compose up --build
```

3. For Dummy Data Run on Local
```bash
npm install
npm run simulate
```

4. Verify the application is running:
```bash
curl http://localhost:3000/v1/ingest/meter
```

The API will be available at `http://localhost:3000`

### Stopping the Application
```bash
docker-compose down
```

### Cleanup (Remove all data)
```bash
docker-compose down -v
```



