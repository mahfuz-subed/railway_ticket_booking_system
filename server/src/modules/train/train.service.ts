import { trainCollection, type Train } from "./train.model.ts";

const loadAllTrains = async (): Promise<Train[]> => {
  return trainCollection.find().toArray();
};

export default {
  loadAllTrains,
};
