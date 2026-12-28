import json
import os
import re
import uuid
from typing import Any, Dict, List, Optional
import aiosqlite
from motor.motor_asyncio import AsyncIOMotorClient

from app.config import settings


def _matches_filter(doc: Dict[str, Any], filt: Optional[Dict[str, Any]]) -> bool:
    if not filt:
        return True
    for key, val in filt.items():
        if key == "$or":
            if not any(_matches_filter(doc, sub) for sub in val):
                return False
            continue
        if key == "$and":
            if not all(_matches_filter(doc, sub) for sub in val):
                return False
            continue

        doc_val = doc.get(key)
        if isinstance(val, dict):
            for op, target in val.items():
                if op == "$regex":
                    flags = re.IGNORECASE if "i" in val.get("$options", "") else 0
                    if doc_val is None or not re.search(target, str(doc_val), flags):
                        return False
                elif op == "$in":
                    if doc_val not in target:
                        return False
                elif op == "$ne":
                    if doc_val == target:
                        return False
                elif op == "$gt":
                    if doc_val is None or not (doc_val > target):
                        return False
                elif op == "$gte":
                    if doc_val is None or not (doc_val >= target):
                        return False
                elif op == "$lt":
                    if doc_val is None or not (doc_val < target):
                        return False
                elif op == "$lte":
                    if doc_val is None or not (doc_val <= target):
                        return False
                elif op == "$options":
                    continue
        else:
            if doc_val != val:
                return False
    return True


class SQLiteCursor:
    def __init__(self, docs: List[Dict[str, Any]]):
        self._docs = docs

    def sort(self, key_or_list: Any, direction: int = 1) -> "SQLiteCursor":
        if isinstance(key_or_list, list):
            for k, d in reversed(key_or_list):
                self._docs.sort(key=lambda x: (x.get(k) is None, str(x.get(k, ""))), reverse=(d < 0))
        else:
            self._docs.sort(
                key=lambda x: (x.get(key_or_list) is None, str(x.get(key_or_list, ""))),
                reverse=(direction < 0),
            )
        return self

    def skip(self, n: int) -> "SQLiteCursor":
        self._docs = self._docs[n:]
        return self

    def limit(self, n: int) -> "SQLiteCursor":
        if n > 0:
            self._docs = self._docs[:n]
        return self

    async def to_list(self, length: Optional[int] = None) -> List[Dict[str, Any]]:
        if length is not None and length > 0:
            return self._docs[:length]
        return self._docs


class SQLiteCollection:
    """Mongo-compatible async collection backed by SQLite for zero-config persistence."""

    def __init__(self, db_path: str, name: str):
        self.db_path = db_path
        self.name = name

    async def _all_docs(self) -> List[Dict[str, Any]]:
        async with aiosqlite.connect(self.db_path) as conn:
            await conn.execute(
                "CREATE TABLE IF NOT EXISTS documents (collection TEXT, id TEXT, data TEXT, PRIMARY KEY (collection, id))"
            )
            async with conn.execute(
                "SELECT data FROM documents WHERE collection = ?", (self.name,)
            ) as cursor:
                rows = await cursor.fetchall()
                return [json.loads(r[0]) for r in rows]

    async def find_one(self, filt: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        docs = await self._all_docs()
        for doc in docs:
            if _matches_filter(doc, filt):
                return doc
        return None

    async def find_list(
        self,
        filt: Optional[Dict[str, Any]] = None,
        sort_by: Optional[str] = None,
        sort_dir: int = -1,
        skip: int = 0,
        limit: int = 0,
    ) -> List[Dict[str, Any]]:
        docs = [d for d in await self._all_docs() if _matches_filter(d, filt)]
        cur = SQLiteCursor(docs)
        if sort_by:
            cur.sort(sort_by, sort_dir)
        if skip:
            cur.skip(skip)
        if limit:
            cur.limit(limit)
        return await cur.to_list()

    async def insert_one(self, doc: Dict[str, Any]) -> Dict[str, Any]:
        new_doc = dict(doc)
        if "_id" not in new_doc or not new_doc["_id"]:
            new_doc["_id"] = str(uuid.uuid4())
        doc_id = str(new_doc["_id"])
        async with aiosqlite.connect(self.db_path) as conn:
            await conn.execute(
                "CREATE TABLE IF NOT EXISTS documents (collection TEXT, id TEXT, data TEXT, PRIMARY KEY (collection, id))"
            )
            await conn.execute(
                "INSERT OR REPLACE INTO documents (collection, id, data) VALUES (?, ?, ?)",
                (self.name, doc_id, json.dumps(new_doc)),
            )
            await conn.commit()
        return new_doc

    async def update_one(self, filt: Dict[str, Any], update: Dict[str, Any]) -> bool:
        existing = await self.find_one(filt)
        if not existing:
            return False
        updated = dict(existing)
        if "$set" in update:
            updated.update(update["$set"])
        else:
            updated.update(update)
        updated["_id"] = existing["_id"]
        async with aiosqlite.connect(self.db_path) as conn:
            await conn.execute(
                "UPDATE documents SET data = ? WHERE collection = ? AND id = ?",
                (json.dumps(updated), self.name, str(existing["_id"])),
            )
            await conn.commit()
        return True

    async def delete_one(self, filt: Dict[str, Any]) -> bool:
        existing = await self.find_one(filt)
        if not existing:
            return False
        async with aiosqlite.connect(self.db_path) as conn:
            await conn.execute(
                "DELETE FROM documents WHERE collection = ? AND id = ?",
                (self.name, str(existing["_id"])),
            )
            await conn.commit()
        return True

    async def count_documents(self, filt: Optional[Dict[str, Any]] = None) -> int:
        docs = await self._all_docs()
        if not filt:
            return len(docs)
        return sum(1 for d in docs if _matches_filter(d, filt))


class MotorCollectionAdapter:
    """Wraps Motor collection with the same helper interface."""

    def __init__(self, col: Any):
        self._col = col

    async def find_one(self, filt: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        doc = await self._col.find_one(filt or {})
        if doc and "_id" in doc:
            doc["_id"] = str(doc["_id"])
        return doc

    async def find_list(
        self,
        filt: Optional[Dict[str, Any]] = None,
        sort_by: Optional[str] = None,
        sort_dir: int = -1,
        skip: int = 0,
        limit: int = 0,
    ) -> List[Dict[str, Any]]:
        cursor = self._col.find(filt or {})
        if sort_by:
            cursor = cursor.sort(sort_by, sort_dir)
        if skip:
            cursor = cursor.skip(skip)
        if limit:
            cursor = cursor.limit(limit)
        docs = await cursor.to_list(length=limit if limit > 0 else 10000)
        for d in docs:
            if "_id" in d:
                d["_id"] = str(d["_id"])
        return docs

    async def insert_one(self, doc: Dict[str, Any]) -> Dict[str, Any]:
        new_doc = dict(doc)
        if "_id" not in new_doc or not new_doc["_id"]:
            new_doc["_id"] = str(uuid.uuid4())
        await self._col.insert_one(new_doc)
        new_doc["_id"] = str(new_doc["_id"])
        return new_doc

    async def update_one(self, filt: Dict[str, Any], update: Dict[str, Any]) -> bool:
        upd = update if "$set" in update else {"$set": update}
        res = await self._col.update_one(filt, upd)
        return res.modified_count > 0 or res.matched_count > 0

    async def delete_one(self, filt: Dict[str, Any]) -> bool:
        res = await self._col.delete_one(filt)
        return res.deleted_count > 0

    async def count_documents(self, filt: Optional[Dict[str, Any]] = None) -> int:
        return await self._col.count_documents(filt or {})


class DatabaseManager:
    def __init__(self):
        self.mode: str = "sqlite"
        self.motor_client: Optional[AsyncIOMotorClient] = None
        self.motor_db: Any = None
        self.sqlite_path: str = os.path.join(
            os.path.dirname(os.path.dirname(__file__)), "data", "svcn_erp.db"
        )

    async def connect(self) -> None:
        if settings.MONGODB_URI:
            try:
                client = AsyncIOMotorClient(
                    settings.MONGODB_URI, serverSelectionTimeoutMS=4000
                )
                await client.admin.command("ping")
                self.motor_client = client
                self.motor_db = client[settings.DATABASE_NAME]
                self.mode = "mongodb"
                print(f"[DB] Connected to MongoDB Atlas ({settings.DATABASE_NAME})")
                return
            except Exception as exc:
                print(f"[DB] MongoDB connection failed ({exc}); falling back to local SQLite store.")
        os.makedirs(os.path.dirname(self.sqlite_path), exist_ok=True)
        self.mode = "sqlite"
        print(f"[DB] Using persistent local document store: {self.sqlite_path}")

    async def close(self) -> None:
        if self.motor_client:
            self.motor_client.close()

    def collection(self, name: str):
        if self.mode == "mongodb" and self.motor_db is not None:
            return MotorCollectionAdapter(self.motor_db[name])
        return SQLiteCollection(self.sqlite_path, name)


db = DatabaseManager()
