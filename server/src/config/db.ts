import { MongoClient } from "mongodb";
import "dotenv/config";

export const client = new MongoClient(
  `mongodb://${process.env.DB_USER}:${process.env.DB_PASS}@ac-iuugcco-shard-00-00.tatme2e.mongodb.net:27017,ac-iuugcco-shard-00-01.tatme2e.mongodb.net:27017,ac-iuugcco-shard-00-02.tatme2e.mongodb.net:27017/?ssl=true&replicaSet=atlas-12qrzu-shard-0&authSource=admin`,
);

export async function ensureIndexes() {
  const trains = db.collection("trains");
  await trains.createIndex({ number: 1 }, { unique: true });
  await trains.createIndex({ createdBy: 1 });

  const bookings = db.collection("bookings");
  await bookings.createIndex({ reference: 1 }, { unique: true });
  await bookings.createIndex({ ownerId: 1, createdAt: -1 });
}

export async function connectToMongoDB() {
  try {
    await client.connect();
    await ensureIndexes();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}

export const db = client.db("railwayDB");

// // Call this only when your application terminates
// export async function disconnectFromMongoDB() {
//   await client.close();
// }
