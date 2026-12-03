import { paymentsCollection } from "./payments.model.ts";

const loadAllPayments = async () => {
  return paymentsCollection.find().toArray();
};

export default {
  loadAllPayments,
};
