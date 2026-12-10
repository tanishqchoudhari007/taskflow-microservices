# TaskFlow Microservices

A full-stack task management application built with **Python, FastAPI, PostgreSQL, HTML, CSS, JavaScript, Docker, and Nginx**. It uses a microservices architecture with separate authentication and task services, and is deployed on AWS EC2 through an automated CI/CD pipeline using GitHub Actions, OIDC, and AWS Systems Manager.

## Features

- User registration and JWT-based authentication
- Project creation and management
- Task creation and management within projects
- User-level access control for projects and tasks
- Responsive web frontend with a dashboard
- Project and task management through the web interface
- Task status tracking (TODO, IN_PROGRESS, COMPLETED)
- Separate PostgreSQL databases for Auth and Task services
- Docker-based microservices architecture
- Nginx reverse proxy, static frontend hosting, and API gateway
- Database migrations using Alembic
- Application and database health checks
- Automated testing and Docker image publishing
- Automated AWS deployment using GitHub Actions and AWS SSM
- GitHub Actions authentication with AWS through OIDC
- Deployment failure recovery using an application rollback mechanism
- Centralized application logging through Amazon CloudWatch
- EC2 CPU, memory, and disk monitoring
- CloudWatch alarms with email notifications through Amazon SNS

## Architecture

```mermaid
flowchart TB
    User[User / Browser]
    Nginx[Nginx - Frontend Hosting and API Gateway]
    Frontend[HTML CSS JavaScript Frontend]

    User --> Nginx
    Nginx -->|Static files| Frontend
    User -->|API Requests| Nginx

    Nginx -->|/api/auth/*| Auth[Auth Service - FastAPI]
    Nginx -->|/api/projects/* and /api/tasks/*| Task[Task Service - FastAPI]

    Auth --> AuthDB[(Auth PostgreSQL Database)]
    Task --> TaskDB[(Task PostgreSQL Database)]

    subgraph AWS EC2
        Nginx
        Frontend
        Auth
        Task
        AuthDB
        TaskDB
        Agent[CloudWatch Agent]
    end

    Auth -.-> CloudWatch[Amazon CloudWatch]
    Task -.-> CloudWatch
    Nginx -.-> CloudWatch
    Agent --> CloudWatch
    CloudWatch --> SNS[Amazon SNS Alerts]
```

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, FastAPI |
| Database | PostgreSQL 16 |
| ORM | SQLAlchemy |
| Authentication | JWT, password hashing |
| Database migrations | Alembic |
| Containers | Docker, Docker Compose |
| API Gateway and Static Hosting | Nginx |
| CI/CD | GitHub Actions |
| Container Registry | GitHub Container Registry (GHCR) |
| Cloud | AWS EC2 |
| Deployment | AWS Systems Manager (SSM), GitHub OIDC |
| Monitoring and Logging | Amazon CloudWatch, CloudWatch Agent |
| Notifications | Amazon SNS |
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
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── app.js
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

Copy the example environment file.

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

This starts the Auth service, Task service, their PostgreSQL databases, and the Nginx gateway. Nginx also serves the frontend files.

### 4. Access the application

Open the frontend in your browser:

```text
http://localhost:8080
```

You can register an account, sign in, create projects, manage tasks, and update task statuses through the web interface.

### 5. Verify the services

```bash
docker compose ps
```

Check the health endpoint:

```bash
curl http://localhost:8080/health
```

### 6. Stop the application

```bash
docker compose down
```

Database volumes are retained when using this command. To remove the database volumes and their data as well, use:

```bash
docker compose down -v
```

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
- Docker Compose manages application containers and their network.
- Persistent named volumes retain database data across container restarts.
- Health checks monitor application and database connectivity.
- Nginx serves the frontend and provides a single entry point for API requests, routing them to the appropriate backend service.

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
| CloudWatch | Collects application logs and infrastructure metrics |
| CloudWatch Agent | Publishes EC2 memory and disk metrics |
| SNS | Sends monitoring notifications |

Security measures include:

- SSH access restricted to an authorized IP address.
- Backend APIs and databases are not publicly exposed.
- Production environment variables are stored outside the Git repository.
- IAM roles follow restricted permissions.
- GitHub Actions uses OIDC instead of long-lived AWS access keys.
- Nginx adds security response headers.
- Nginx limits incoming request body size.

## Monitoring and Alerts

Amazon CloudWatch provides infrastructure monitoring and centralized application log collection for the production environment.

### CloudWatch Metrics

The CloudWatch Agent runs on the EC2 instance and publishes metrics to the `CWAgent` namespace.

The following metrics are collected at 60-second intervals:

| Metric | Description |
|---|---|
| `mem_used_percent` | EC2 memory utilization |
| `disk_used_percent` | Root filesystem disk utilization |

EC2 CPU utilization is monitored using native CloudWatch metrics.

### Centralized Application Logging

Docker uses the native `awslogs` logging driver to forward container logs directly to CloudWatch Logs.

| Service | CloudWatch Log Group |
|---|---|
| Auth API | `/taskflow/production/auth` |
| Task API | `/taskflow/production/task` |
| Nginx | `/taskflow/production/nginx` |

Application logs include request methods, paths, response status codes, and request processing durations. Nginx provides access and error logs.

The CloudWatch Agent is used for EC2 metrics collection, while Docker handles application log forwarding.

### CloudWatch Alarms

Three CloudWatch alarms monitor production infrastructure:

| Alarm | Metric | Threshold |
|---|---|---|
| `TaskFlow-High-CPU` | CPU utilization | Above 80% |
| `TaskFlow-High-Memory` | Memory utilization | Above 80% |
| `TaskFlow-High-Disk` | Disk utilization | Above 80% |

The alarms use a five-minute evaluation period and notify through the `TaskFlow-Alerts` Amazon SNS topic.

Amazon SNS delivers email notifications when an alarm enters its alarm state.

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
- Expand automated integration and deployment testing.
- Explore infrastructure provisioning using Terraform.
- Explore Kubernetes for container orchestration.

---

**Author:** [tanishqchoudhari007](https://github.com/tanishqchoudhari007)

**Repository:** [TaskFlow Microservices](https://github.com/tanishqchoudhari007/taskflow-microservices)