import mongoose from "mongoose";
import { AppError } from "./errors";

const cache = globalThis as typeof globalThis & { agentVaultMongo?: Promise<typeof mongoose> };

export function databaseConfigured() {
  return Boolean(process.env.MONGODB_URI);
}

export function database() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new AppError("The Mission Noir database is unavailable.", 503);
  return cache.agentVaultMongo ??= mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB || "agentvault", serverSelectionTimeoutMS: 4000,
  }).catch(error => {
    delete cache.agentVaultMongo;
    throw error;
  });
}
