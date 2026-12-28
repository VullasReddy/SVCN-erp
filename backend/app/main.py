from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import db
from app.seed import seed_database
from app.routers.auth_router import router as auth_router
from app.routers.dashboard_router import router as dashboard_router
from app.routers.role_dashboards_router import router as role_dashboards_router
from app.routers.super_admin_router import router as super_admin_router
from app.routers.feenest_router import router as feenest_router
from app.routers.erp_routers import (
    attendance_router,
    courses_router,
    exams_router,
    faculty_router,
    fees_router,
    hostel_router,
    notices_router,
    placements_router,
    students_router,
    system_router,
    timetables_router,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await db.connect()
    await seed_database()
    yield
    await db.close()


app = FastAPI(
    title="SVCN College ERP Management System API",
    description="Production REST API for Sree Venkateswara College of Engineering, Nellore",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(dashboard_router)
app.include_router(students_router)
app.include_router(faculty_router)
app.include_router(attendance_router)
app.include_router(exams_router)
app.include_router(timetables_router)
app.include_router(courses_router)
app.include_router(placements_router)
app.include_router(fees_router)
app.include_router(notices_router)
app.include_router(hostel_router)
app.include_router(system_router)
app.include_router(role_dashboards_router)
app.include_router(super_admin_router)
app.include_router(feenest_router)


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "database_mode": db.mode, "college": "SVCN Nellore"}
