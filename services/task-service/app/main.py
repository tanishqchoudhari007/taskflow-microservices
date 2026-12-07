
import logging
import time

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.database.connection import engine
from app.api.routes.projects import router as projects_router
from app.api.routes.tasks import router as tasks_router


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S"
)

logger = logging.getLogger("taskflow.task")

app = FastAPI(title="TaskFlow Task Service")

app.include_router(projects_router)
app.include_router(tasks_router)


@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.perf_counter()

    try:
        response = await call_next(request)
    except Exception:
        logger.exception(
            "service=task-service event=request_failed method=%s path=%s",
            request.method,
            request.url.path
        )
        raise

    duration_ms = (time.perf_counter() - start_time) * 1000

    logger.info(
        "service=task-service event=request_completed "
        "method=%s path=%s status_code=%s duration_ms=%.2f",
        request.method,
        request.url.path,
        response.status_code,
        duration_ms
    )

    return response


@app.get("/health")
def health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "healthy",
            "service": "task-service",
            "database": "connected"
        }

    except SQLAlchemyError:
        logger.exception(
            "service=task-service event=health_check_failed database=unavailable"
        )

        return JSONResponse(
            status_code=503,
            content={
                "status": "unhealthy",
                "service": "task-service",
                "database": "unavailable"
            }
        )


@app.get("/db-test")
def database_test():
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))

        return {
            "database": result.scalar()
        }
