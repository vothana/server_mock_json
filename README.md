# Mock API Server

A lightweight, extensible Node.js mock server for testing with JSON data. Automatically serves JSON files from categorized folders with smart request matching and configuration-based routing.

## Features

- **Modular Route Configuration**: Split routes by feature in separate JSON files
- **Auto-Discovery**: Automatically maps folder structure to endpoints
- **Smart Request Matching**: Match by path, query parameters, and request body
- **Hot Reload**: Automatically reloads JSON files and route configs on change
- **Health Check**: `/health` endpoint for server availability
- **Endpoint Discovery**: `/api/map` endpoint returns all available routes
- **CORS Support**: Configurable CORS for local development
- **Response Delays**: Simulate network latency for testing

## Quick Start

### Installation

```bash
pnpm install --ignore-workspace
```

### Start Server

```bash
pnpm dev
```

The server will start on `http://localhost:3001` by default.

### Test the Server

```bash
# Health check
curl http://localhost:3001/health

# Get all available endpoints
curl http://localhost:3001/api/map

# Make a request
curl http://localhost:3001/qcm
```

## Project Structure

```
z_server/
├── src/
│   ├── server.ts              # Main Express server
│   ├── config/
│   │   ├── routes.ts          # Route configuration loader
│   │   └── server.ts          # Server settings
│   ├── handlers/
│   │   ├── route-handler.ts   # Route matching & response
│   │   ├── file-loader.ts     # JSON file loading with caching
│   │   ├── health-handler.ts  # Health check endpoint
│   │   └── map-handler.ts     # Endpoint discovery
│   ├── middleware/
│   │   ├── cors.ts            # CORS configuration
│   │   ├── logger.ts          # Request logging
│   │   └── error-handler.ts   # Error handling
│   └── utils/
│       ├── path-matcher.ts    # Smart path/query/body matching
│       ├── response-builder.ts # Response formatting
│       └── route-discovery.ts # Auto-discover routes
├── config/
│   ├── routes/                # Route configuration files
│   │   ├── assessment.json
│   │   └── exam.json
│   └── server.json            # Server settings
├── json/                      # JSON response files
│   ├── assessment/
│   └── courses/
└── package.json
```

## Configuration

### Server Settings (`config/server.json`)

```json
{
  "port": 3001,
  "cors": {
    "enabled": true,
    "origin": "*"
  }
}
```

### Route Configuration (`config/routes/assessment.json`)

```json
{
  "routes": [
    {
      "method": "GET",
      "path": "/qcm",
      "file": "json/assessment/qcm_response.json",
      "status": 200
    },
    {
      "method": "GET",
      "path": "/exam/detail",
      "match": {
        "query": { "id": "string" }
      },
      "file": "json/assessment/exam_detail_response.json",
      "status": 200
    },
    {
      "method": "POST",
      "path": "/qcm/stop",
      "file": "json/assessment/mock/qcm_response_mock.json",
      "status": 200,
      "delay": 500
    }
  ]
}
```

## Route Configuration Options

### Basic Route

```json
{
  "method": "GET",
  "path": "/qcm",
  "file": "json/assessment/qcm_response.json",
  "status": 200
}
```

### Route with Query Matching

```json
{
  "method": "GET",
  "path": "/exam/detail",
  "match": {
    "query": { "id": "123" }
  },
  "file": "json/assessment/exam_detail_123.json",
  "status": 200
}
```

### Route with Response Delay

```json
{
  "method": "POST",
  "path": "/qcm/stop",
  "file": "json/assessment/qcm_response_mock.json",
  "status": 200,
  "delay": 500
}
```

## Convention-Based Auto-Discovery

For simple routes, you don't need explicit configuration. The server will automatically discover JSON files:

- `GET /qcm` → `json/assessment/qcm.json` or `json/assessment/qcm_response.json`
- `GET /exam/detail` → `json/assessment/exam/detail.json` or `json/assessment/exam_detail.json`
- `POST /qcm/stop` → `json/assessment/qcm/stop_post.json` or `json/assessment/qcm_stop.json`

**Priority:**

1. Explicit config in `config/routes/*.json` (highest priority)
2. Convention-based file discovery (fallback)
3. 404 if no match found

## Special Endpoints

### Health Check

```bash
GET /health
```

Returns:

```json
{
  "status": "ok",
  "timestamp": 1234567890
}
```

### Endpoint Map

```bash
GET /api/map
```

Returns:

```json
{
  "endpoints": [
    "/qcm",
    "/exam",
    "/exam/detail",
    "/qcm/stop"
  ],
  "count": 4,
  "configured": 3,
  "discovered": 1
}
```

## Integration with Frontend

The mock server integrates seamlessly with the frontend HTTP utility. See the main project's `src/utils/http.ts` for the auto-discovery implementation.

### Environment Variables

Add to `.env.local`:

```bash
VITE_TEST_SERVER_URL=http://localhost:3001
```

The HTTP interceptor will:

1. Check if mock server is running (health check)
2. Get available endpoints from `/api/map`
3. Route requests to mock server only if endpoint is available
4. Fall back to real API automatically

## Development

### Watch Mode

```bash
pnpm dev
```

The server will:

- Watch for JSON file changes and reload automatically
- Watch for route config changes and reload routes
- Log all requests and responses

### Build

```bash
pnpm build
```

### Type Check

```bash
pnpm type-check
```

## Best Practices

1. **Split Routes by Feature**: Create separate config files for each feature (e.g., `assessment.json`, `exam.json`)
2. **Use Explicit Config for Complex Routes**: Only create config entries for routes that need special handling
3. **Leverage Auto-Discovery**: Let the server auto-discover simple routes from file structure
4. **Organize JSON Files**: Keep JSON files organized in folders matching your API structure
5. **Use Response Delays**: Add delays to simulate network latency for testing loading states

## Troubleshooting

### Server won't start

- Check if port 3001 is already in use
- Verify `config/server.json` is valid JSON
- Check that `json` directory exists

### Routes not working

- Check route config files in `config/routes/` are valid JSON
- Verify JSON files exist in the specified paths
- Check server logs for error messages

### Files not reloading

- Ensure file watcher has permissions to watch the directories
- Check that JSON files are being saved (not just edited in memory)
- Restart the server if file watching fails

## License

MIT
