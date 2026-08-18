#!/bin/sh
set -e

# Only run migrations for server or worker processes
if [ "$1" = "node" ] && ([ "$2" = "src/server.js" ] || [ "$2" = "src/scheduler.js" ]); then
  echo "Running database migrations..."
  npx drizzle-kit migrate
fi

echo "Starting application..."
exec "$@"