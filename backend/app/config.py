import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    MONGODB_URI: str = os.getenv("MONGODB_URI", "").strip()
    DATABASE_NAME: str = os.getenv("DATABASE_NAME", "svcn_college_erp").strip()
    JWT_SECRET: str = os.getenv(
        "JWT_SECRET", "svcn-nellore-erp-super-secret-key-2026-change-in-production"
    )
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "720"))
    CORS_ORIGINS: list[str] = [
        o.strip()
        for o in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if o.strip()
    ]

    # FeeNest (fee software). The college's own UPI / bank gets the money; FeeNest only records it.
    FEENEST_URL: str = os.getenv("FEENEST_URL", "").strip().rstrip("/")
    FEENEST_API_KEY: str = os.getenv("FEENEST_API_KEY", "").strip()
    FEENEST_COLLEGE: str = os.getenv("FEENEST_COLLEGE", "svcn").strip()


settings = Settings()
