# TaskFlow Microservices

A containerized task management application built using Python, FastAPI, PostgreSQL, Docker, and Nginx.

## Architecture

- Auth Service – user registration, login, and JWT authentication.
- Task Service – project and task management.
- PostgreSQL – separate databases for each service.
- Nginx – API gateway and reverse proxy.
- Docker Compose – container orchestration.

## CI/CD Pipeline

- GitHub Actions runs automated tests and validates Docker configurations.
- Docker images are built and published to GitHub Container Registry (GHCR).
- GitHub OIDC authenticates with AWS.
- AWS Systems Manager (SSM) deploys the application to EC2 after successful CI.