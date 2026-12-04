import { MongoClient } from "mongodb";

const state = globalThis as typeof globalThis & { formeMongo?: MongoClient };

export function database() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is missing");
  const client = state.formeMongo ??= new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  return { client, db: client.db(process.env.MONGODB_DATABASE || "forme") };
}
