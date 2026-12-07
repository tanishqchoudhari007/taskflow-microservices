
import logging
import time

from fastapi import FastAPI, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.api.routes.auth import router as auth_router


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S"
)

logger = logging.getLogger("taskflow.auth")

app = FastAPI(title="TaskFlow Auth Service")

app.include_router(auth_router)


@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.perf_counter()

    try:
        response = await call_next(request)
    except Exception:
        logger.exception(
            "service=auth-service event=request_failed method=%s path=%s",
            request.method,
            request.url.path
        )
        raise

    duration_ms = (time.perf_counter() - start_time) * 1000

    logger.info(
        "service=auth-service event=request_completed "
        "method=%s path=%s status_code=%s duration_ms=%.2f",
        request.method,
        request.url.path,
        response.status_code,
        duration_ms
    )

    return response


@app.get("/health")
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))

        return {
            "status": "healthy",
            "service": "auth-service",
            "database": "connected"
        }

    except SQLAlchemyError:
        logger.exception(
            "service=auth-service event=health_check_failed database=unavailable"
        )

        return JSONResponse(
            status_code=503,
            content={
                "status": "unhealthy",
                "service": "auth-service",
                "database": "unavailable"
            }
        )


@app.get("/db-test")
def database_test(db: Session = Depends(get_db)):
    return {
        "status": "database session created successfully"
    }
