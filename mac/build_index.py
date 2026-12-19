"""Builds the ChromaDB index of past repairs, from the dataset prepared by O01.

Run: mac/.venv/bin/python mac/build_index.py
One entry per finished breakdown visit on a known machine. Written in mac/index/, ignored by Git.
"""

import shutil
import time

import chromadb
from chromadb.config import Settings

from engine import COLLECTION, INDEX_DIR, embed, read_table, simplify

BATCH = 64


def main() -> None:
    start = time.time()
    machines = {m["id"]: m for m in read_table("machines.json")}
    visits = [
        v
        for v in read_table("visites.json")
        if v["type"] == "depannage"
        and v["statut"] == "terminee"
        and v["symptome"]
        and v["date"] is not None
        and v["machineId"] in machines
    ]
    # The same words come back thousands of times: each distinct symptom is embedded once.
    symptoms = sorted({simplify(v["symptome"]) for v in visits})
    vectors: dict[str, list[float]] = {}
    for i in range(0, len(symptoms), BATCH):
        batch = symptoms[i : i + BATCH]
        vectors.update(zip(batch, embed(batch)))

    shutil.rmtree(INDEX_DIR, ignore_errors=True)
    client = chromadb.PersistentClient(str(INDEX_DIR), settings=Settings(anonymized_telemetry=False))
    collection = client.create_collection(COLLECTION, metadata={"hnsw:space": "cosine"})
    for i in range(0, len(visits), 4000):
        batch = visits[i : i + 4000]
        collection.add(
            ids=[v["id"] for v in batch],
            embeddings=[vectors[simplify(v["symptome"])] for v in batch],
            metadatas=[
                {
                    "jour": v["date"],
                    "machine": v["machineId"],
                    "type": machines[v["machineId"]]["type"] or "",
                    "marque": machines[v["machineId"]]["marque"] or "",
                    "symptome": v["symptome"],
                    "piece": (v["piecesCitees"] or "").split(" ")[0],
                }
                for v in batch
            ],
        )
    print(f"{collection.count()} repairs, {len(symptoms)} distinct symptoms, {time.time() - start:.0f} s")


if __name__ == "__main__":
    main()
