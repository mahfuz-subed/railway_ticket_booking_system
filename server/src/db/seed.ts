import { client, connectToMongoDB, db } from "../config/db.ts";
import type { Train } from "../modules/train/train.model.ts";

type StationSeed = {
  code: string;
  name: string;
};

const STATIONS: StationSeed[] = [
  { code: "DAC", name: "Dhaka (Kamalapur)" },
  { code: "CHT", name: "Chattogram" },
  { code: "SYL", name: "Sylhet" },
  { code: "RAJ", name: "Rajshahi" },
  { code: "KHL", name: "Khulna" },
  { code: "DNJ", name: "Dinajpur" },
  { code: "BHA", name: "Bhairab Bazar" },
  { code: "ISH", name: "Ishwardi" },
  { code: "COM", name: "Cumilla" },
  { code: "MYM", name: "Mymensingh" },
  { code: "RNG", name: "Rangpur" },
  { code: "BOG", name: "Bogura" },
];

type TrainSeedSpec = {
  number: string;
  name: string;
  acFareBdtMinor: number;
  nonAcFareBdtMinor: number;
  stops: Train["stops"];
};

const TRAINS: TrainSeedSpec[] = [
  {
    number: "T101",
    name: "Subarna Express",
    acFareBdtMinor: 45000,
    nonAcFareBdtMinor: 31000,
    stops: [
      { stationCode: "DAC", order: 1, departureTime: "07:00" },
      { stationCode: "COM", order: 2, arrivalTime: "09:10", departureTime: "09:15" },
      { stationCode: "CHT", order: 3, arrivalTime: "12:20" },
    ],
  },
  {
    number: "T102",
    name: "Sonar Bangla Express",
    acFareBdtMinor: 46000,
    nonAcFareBdtMinor: 32000,
    stops: [
      { stationCode: "CHT", order: 1, departureTime: "17:00" },
      { stationCode: "COM", order: 2, arrivalTime: "19:55", departureTime: "20:00" },
      { stationCode: "DAC", order: 3, arrivalTime: "22:15" },
    ],
  },
  {
    number: "T103",
    name: "Parabat Express",
    acFareBdtMinor: 38000,
    nonAcFareBdtMinor: 27500,
    stops: [
      { stationCode: "DAC", order: 1, departureTime: "06:20" },
      { stationCode: "BHA", order: 2, arrivalTime: "07:50", departureTime: "07:55" },
      { stationCode: "SYL", order: 3, arrivalTime: "13:00" },
    ],
  },
  {
    number: "T104",
    name: "Upaban Express",
    acFareBdtMinor: 38000,
    nonAcFareBdtMinor: 27500,
    stops: [
      { stationCode: "SYL", order: 1, departureTime: "23:30" },
      { stationCode: "BHA", order: 2, arrivalTime: "04:10", departureTime: "04:15" },
      { stationCode: "DAC", order: 3, arrivalTime: "05:50" },
    ],
  },
  {
    number: "T105",
    name: "Padma Express",
    acFareBdtMinor: 41000,
    nonAcFareBdtMinor: 29000,
    stops: [
      { stationCode: "DAC", order: 1, departureTime: "22:45" },
      { stationCode: "ISH", order: 2, arrivalTime: "02:35", departureTime: "02:45" },
      { stationCode: "RAJ", order: 3, arrivalTime: "04:30" },
    ],
  },
  {
    number: "T106",
    name: "Silk City Express",
    acFareBdtMinor: 41000,
    nonAcFareBdtMinor: 29000,
    stops: [
      { stationCode: "RAJ", order: 1, departureTime: "07:40" },
      { stationCode: "ISH", order: 2, arrivalTime: "09:15", departureTime: "09:25" },
      { stationCode: "DAC", order: 3, arrivalTime: "13:30" },
    ],
  },
  {
    number: "T107",
    name: "Sundarban Express",
    acFareBdtMinor: 49000,
    nonAcFareBdtMinor: 34000,
    stops: [
      { stationCode: "DAC", order: 1, departureTime: "08:15" },
      { stationCode: "ISH", order: 2, arrivalTime: "12:15", departureTime: "12:25" },
      { stationCode: "KHL", order: 3, arrivalTime: "16:40" },
    ],
  },
  {
    number: "T108",
    name: "Chitra Express",
    acFareBdtMinor: 49000,
    nonAcFareBdtMinor: 34000,
    stops: [
      { stationCode: "KHL", order: 1, departureTime: "09:00" },
      { stationCode: "ISH", order: 2, arrivalTime: "13:10", departureTime: "13:20" },
      { stationCode: "DAC", order: 3, arrivalTime: "17:50" },
    ],
  },
  {
    number: "T109",
    name: "Ekota Express",
    acFareBdtMinor: 52000,
    nonAcFareBdtMinor: 36000,
    stops: [
      { stationCode: "DAC", order: 1, departureTime: "10:15" },
      { stationCode: "ISH", order: 2, arrivalTime: "14:20", departureTime: "14:30" },
      { stationCode: "BOG", order: 3, arrivalTime: "16:30", departureTime: "16:35" },
      { stationCode: "DNJ", order: 4, arrivalTime: "19:45" },
    ],
  },
  {
    number: "T110",
    name: "Drutajan Express",
    acFareBdtMinor: 52000,
    nonAcFareBdtMinor: 36000,
    stops: [
      { stationCode: "DNJ", order: 1, departureTime: "07:40" },
      { stationCode: "BOG", order: 2, arrivalTime: "10:40", departureTime: "10:45" },
      { stationCode: "ISH", order: 3, arrivalTime: "12:45", departureTime: "12:55" },
      { stationCode: "DAC", order: 4, arrivalTime: "17:10" },
    ],
  },
  {
    number: "T111",
    name: "Rangpur Express",
    acFareBdtMinor: 51000,
    nonAcFareBdtMinor: 35000,
    stops: [
      { stationCode: "DAC", order: 1, departureTime: "09:10" },
      { stationCode: "BOG", order: 2, arrivalTime: "15:10", departureTime: "15:20" },
      { stationCode: "RNG", order: 3, arrivalTime: "18:30" },
    ],
  },
  {
    number: "T112",
    name: "Kurigram Express",
    acFareBdtMinor: 51000,
    nonAcFareBdtMinor: 35000,
    stops: [
      { stationCode: "RNG", order: 1, departureTime: "08:00" },
      { stationCode: "BOG", order: 2, arrivalTime: "11:00", departureTime: "11:10" },
      { stationCode: "DAC", order: 3, arrivalTime: "17:30" },
    ],
  },
  {
    number: "T113",
    name: "Tista Express",
    acFareBdtMinor: 28000,
    nonAcFareBdtMinor: 19000,
    stops: [
      { stationCode: "DAC", order: 1, departureTime: "07:30" },
      { stationCode: "MYM", order: 2, arrivalTime: "10:40" },
    ],
  },
  {
    number: "T114",
    name: "Brahmaputra Express",
    acFareBdtMinor: 28000,
    nonAcFareBdtMinor: 19000,
    stops: [
      { stationCode: "MYM", order: 1, departureTime: "15:10" },
      { stationCode: "DAC", order: 2, arrivalTime: "18:30" },
    ],
  },
  {
    number: "T115",
    name: "Mahanagar Provati",
    acFareBdtMinor: 44000,
    nonAcFareBdtMinor: 30000,
    stops: [
      { stationCode: "DAC", order: 1, departureTime: "07:45" },
      { stationCode: "BHA", order: 2, arrivalTime: "09:15", departureTime: "09:20" },
      { stationCode: "COM", order: 3, arrivalTime: "11:05", departureTime: "11:10" },
      { stationCode: "CHT", order: 4, arrivalTime: "14:00" },
    ],
  },
  {
    number: "T116",
    name: "Mahanagar Godhuli",
    acFareBdtMinor: 44000,
    nonAcFareBdtMinor: 30000,
    stops: [
      { stationCode: "CHT", order: 1, departureTime: "15:00" },
      { stationCode: "COM", order: 2, arrivalTime: "17:45", departureTime: "17:50" },
      { stationCode: "BHA", order: 3, arrivalTime: "19:35", departureTime: "19:40" },
      { stationCode: "DAC", order: 4, arrivalTime: "21:25" },
    ],
  },
  {
    number: "T117",
    name: "Kalni Express",
    acFareBdtMinor: 37000,
    nonAcFareBdtMinor: 26500,
    stops: [
      { stationCode: "DAC", order: 1, departureTime: "15:00" },
      { stationCode: "BHA", order: 2, arrivalTime: "16:30", departureTime: "16:35" },
      { stationCode: "SYL", order: 3, arrivalTime: "21:30" },
    ],
  },
  {
    number: "T118",
    name: "Jayantika Express",
    acFareBdtMinor: 37000,
    nonAcFareBdtMinor: 26500,
    stops: [
      { stationCode: "SYL", order: 1, departureTime: "11:15" },
      { stationCode: "BHA", order: 2, arrivalTime: "16:05", departureTime: "16:10" },
      { stationCode: "DAC", order: 3, arrivalTime: "17:45" },
    ],
  },
  {
    number: "T119",
    name: "Dhumketu Express",
    acFareBdtMinor: 41500,
    nonAcFareBdtMinor: 29500,
    stops: [
      { stationCode: "DAC", order: 1, departureTime: "06:00" },
      { stationCode: "ISH", order: 2, arrivalTime: "09:50", departureTime: "10:00" },
      { stationCode: "RAJ", order: 3, arrivalTime: "11:40" },
    ],
  },
  {
    number: "T120",
    name: "Banalata Express",
    acFareBdtMinor: 43000,
    nonAcFareBdtMinor: 30500,
    stops: [
      { stationCode: "RAJ", order: 1, departureTime: "07:00" },
      { stationCode: "DAC", order: 2, arrivalTime: "11:30" },
    ],
  },
];

async function runSeed() {
  const connected = await connectToMongoDB();
  if (!connected) {
    throw new Error("Could not connect to MongoDB. Check server/.env credentials.");
  }

  const stationsCol = db.collection<StationSeed>("stations");
  const trainsCol = db.collection<Train>("trains");
  const seatsCol = db.collection("seats");

  await stationsCol.createIndex({ code: 1 }, { unique: true });
  await seatsCol.createIndex({ trainId: 1, class: 1, number: 1 }, { unique: true });

  for (const station of STATIONS) {
    await stationsCol.updateOne(
      { code: station.code },
      { $setOnInsert: station },
      { upsert: true },
    );
  }

  const now = new Date();
  let seatUpserts = 0;

  for (const spec of TRAINS) {
    await trainsCol.updateOne(
      { number: spec.number },
      {
        $setOnInsert: {
          number: spec.number,
          name: spec.name,
          timezone: "Asia/Dhaka",
          utcOffset: "+06:00",
          classes: [
            { class: "AC", fareBdtMinor: spec.acFareBdtMinor },
            { class: "NON_AC", fareBdtMinor: spec.nonAcFareBdtMinor },
          ],
          stops: spec.stops,
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true },
    );

    const trainDoc = await trainsCol.findOne({ number: spec.number });
    if (!trainDoc?._id) {
      continue;
    }

    for (const seatClass of ["AC", "NON_AC"] as const) {
      for (let num = 1; num <= 10; num += 1) {
        const seatNumber = String(num);
        await seatsCol.updateOne(
          { trainId: trainDoc._id, class: seatClass, number: seatNumber },
          {
            $setOnInsert: {
              trainId: trainDoc._id,
              class: seatClass,
              number: seatNumber,
            },
          },
          { upsert: true },
        );
        seatUpserts += 1;
      }
    }
  }

  process.stdout.write(
    `Seeded ${STATIONS.length} stations, ${TRAINS.length} trains, and ${seatUpserts} seats.\n`,
  );
}

runSeed()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Seed failed: ${message}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.close();
  });
