# TaskFlow Microservices

A containerized task management application built with **Python, FastAPI, PostgreSQL, Docker, and Nginx**, deployed on AWS with an automated CI/CD pipeline using GitHub Actions, OIDC, and AWS Systems Manager.

## Features

- User registration and JWT-based authentication
- Project creation and management
- Task creation and management within projects
- User-level access control for projects and tasks
- Separate PostgreSQL databases for Auth and Task services
- Docker-based microservices architecture
- Nginx reverse proxy and API gateway
- Automated testing and Docker image publishing
- Automated AWS deployment using GitHub Actions and AWS SSM
- Deployment failure recovery using an application rollback mechanism
- EC2 monitoring and CPU alerting through CloudWatch and SNS

## Architecture

```mermaid
flowchart TB
    User[Client]
    Nginx[Nginx API Gateway]

    User --> Nginx

    Nginx -->|/api/auth/*| Auth[Auth Service - FastAPI]
    Nginx -->|/api/projects/* and /api/tasks/*| Task[Task Service - FastAPI]

    Auth --> AuthDB[(Auth PostgreSQL Database)]
    Task --> TaskDB[(Task PostgreSQL Database)]

    subgraph AWS EC2
        Nginx
        Auth
        Task
        AuthDB
        TaskDB
    end
```

## Technology Stack

| Category | Technologies |
|---|---|
| Backend | Python, FastAPI |
| Database | PostgreSQL 16 |
| ORM | SQLAlchemy |
| Authentication | JWT, password hashing |
| Database migrations | Alembic |
| Containers | Docker, Docker Compose |
| API Gateway | Nginx |
| CI/CD | GitHub Actions |
| Container Registry | GitHub Container Registry (GHCR) |
| Cloud | AWS EC2 |
| Deployment | AWS Systems Manager (SSM), GitHub OIDC |
| Monitoring | Amazon CloudWatch, Amazon SNS |
| Version Control | Git, GitHub |

## Project Structure

```text
taskflow-microservices/
│
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── deploy.yml
│
├── nginx/
│   └── nginx.conf
│
├── services/
│   ├── auth-service/
│   │   ├── app/
│   │   ├── alembic/
│   │   ├── tests/
│   │   ├── Dockerfile
│   │   └── requirements.txt
│   │
│   └── task-service/
│       ├── app/
│       ├── alembic/
│       ├── tests/
│       ├── Dockerfile
│       └── requirements.txt
│
├── .env.example
├── .gitignore
├── docker-compose.yml
├── docker-compose.prod.yml
└── README.md
```

## Local Setup

### Prerequisites

- Git
- Docker Desktop
- Docker Compose
- Python 3.12 (for running tests locally)

### 1. Clone the repository

```bash
git clone https://github.com/tanishqchoudhari007/taskflow-microservices.git
cd taskflow-microservices
```

### 2. Configure environment variables

Copy the example environment file:

**PowerShell:**
```powershell
Copy-Item .env.example .env
```

Update `.env` with your own local credentials and a strong random JWT secret.

Required variables:

```env
POSTGRES_USER=taskflow
POSTGRES_PASSWORD=your-local-password
JWT_SECRET_KEY=your-long-random-secret
IMAGE_TAG=latest
```

Never commit your actual `.env` file or production secrets.

### 3. Start the application

```bash
docker compose up --build -d
```

This starts the Auth service, Task service, their PostgreSQL databases, and the Nginx gateway.

### 4. Verify the services

```bash
docker compose ps
```

Check the health endpoint:

```bash
curl http://localhost:8080/health
```

### 5. Stop the application

```bash
docker compose down
```

Database volumes are retained when using this command. To remove the database volumes and their data as well, use `docker compose down -v`.

## API Reference

The application exposes its APIs through the Nginx gateway.

Base URL for local development:

```text
http://localhost:8080
```

### Authentication Service

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Authenticate and receive a JWT |
| GET | `/api/auth/me` | Retrieve the authenticated user |

### Project Service

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/projects/` | Create a project |
| GET | `/api/projects/` | List the authenticated user's projects |
| GET | `/api/projects/{project_id}` | Retrieve a project |
| PUT | `/api/projects/{project_id}` | Update a project |
| DELETE | `/api/projects/{project_id}` | Delete a project |

### Task Service

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/tasks/` | Create a task |
| GET | `/api/tasks/` | List the authenticated user's tasks |
| GET | `/api/tasks/{task_id}` | Retrieve a task |
| PUT | `/api/tasks/{task_id}` | Update a task |
| DELETE | `/api/tasks/{task_id}` | Delete a task |

Project and task endpoints require JWT authentication. Users can access only projects they own and tasks belonging to their projects.

## Database and Container Design

- Auth Service and Task Service use separate PostgreSQL databases.
- SQLAlchemy handles database interactions.
- Alembic manages database schema migrations.
- Docker Compose manages the application containers and their network.
- Persistent named volumes retain database data across container restarts.
- Health checks monitor database and application container health.
- Nginx provides a single entry point and routes requests to the appropriate backend service.

### Local vs Production Configuration

The project uses separate Compose configurations:

- `docker-compose.yml` builds application images locally and exposes development ports.
- `docker-compose.prod.yml` pulls versioned application images from GHCR and keeps backend services and databases internal to the Docker network. Only Nginx exposes port 80.

## CI/CD Pipeline

The project uses two GitHub Actions workflows.

### Continuous Integration — `ci.yml`

Triggered by pushes and pull requests targeting the `main` branch.

The validation job:

1. Checks out the repository.
2. Sets up Python 3.12.
3. Checks Python syntax for both services.
4. Runs automated tests for both services.
5. Validates local and production Docker Compose configurations.
6. Validates the Nginx configuration.

The Docker build job runs after validation succeeds:

- Builds separate Auth and Task service images using Docker Buildx.
- Tags images with `latest` and the full Git commit SHA.
- Publishes images to GitHub Container Registry on pushes.
- Uses GitHub Actions caching to improve build efficiency.

Pull requests are validated and built, but their images are not published.

### Continuous Deployment — `deploy.yml`

Deployment starts only after a successful CI run triggered by a push to `main`.

The deployment process:

1. GitHub Actions authenticates with AWS using OpenID Connect (OIDC) and an IAM role.
2. AWS Systems Manager sends the deployment script to the EC2 instance.
3. The deployment script records the previous Git commit and image tag.
4. The application is updated to the new commit and corresponding GHCR images.
5. Alembic migrations are applied to both databases.
6. Docker Compose updates the application containers.
7. Nginx is restarted and the application health endpoint is checked.
8. Deployment status is reported back to GitHub Actions.

No long-lived AWS access keys or SSH private keys are required by the deployment workflow.

## AWS Infrastructure

The production application runs on an Ubuntu EC2 instance.

| Component | Purpose |
|---|---|
| Amazon EC2 | Hosts the application |
| Docker Compose | Runs application containers |
| GHCR | Stores versioned service images |
| IAM and OIDC | Provides GitHub Actions access to AWS |
| AWS Systems Manager | Executes remote deployment commands |
| EBS volumes | Provides persistent instance storage |
| CloudWatch | Monitors EC2 metrics |
| SNS | Sends monitoring notifications |

Security measures include:

- SSH access restricted to an authorized IP address.
- Backend APIs and databases are not publicly exposed.
- Production environment variables are stored outside the Git repository.
- IAM roles follow restricted permissions.
- Nginx adds security response headers.
- Nginx limits incoming request body size.

## Monitoring and Alerts

Amazon CloudWatch monitors EC2 CPU utilization.

A CloudWatch alarm named `TaskFlow-High-CPU` monitors average CPU utilization and triggers when it exceeds 80% for the configured five-minute period.

Amazon SNS delivers email notifications when the alarm enters its alarm state.

## Deployment Rollback

The deployment workflow includes an automatic application rollback mechanism.

Before deployment, it saves the currently deployed Git commit and image tag.

If a deployment command fails, the workflow attempts to:

1. Restore the previous Git commit.
2. Restore the previous production image tag.
3. Restart the application using Docker Compose.
4. Restart Nginx.
5. Verify application health.

**Rollback limitation:** Application rollback does not automatically reverse database migrations. Database changes must therefore be designed to remain compatible with the previous application version. Automatic rollback has been implemented, but has not been deliberately tested by forcing a production deployment failure.

## Future Improvements

- Configure HTTPS using a custom domain and Let's Encrypt.
- Introduce centralized application logging.
- Add more comprehensive application and infrastructure monitoring.
- Expand automated integration and deployment testing.
- Explore infrastructure provisioning using Terraform.

---

**Author:** [tanishqchoudhari007](https://github.com/tanishqchoudhari007)

**Repository:** [TaskFlow Microservices](https://github.com/tanishqchoudhari007/taskflow-microservices)