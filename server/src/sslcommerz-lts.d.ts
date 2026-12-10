declare module "sslcommerz-lts" {
  type InitData = Record<string, string | number>;

  type InitResponse = {
    GatewayPageURL: string;
  };

  type ValidateData = {
    val_id: unknown;
  };

  type ValidateResponse = {
    status: string;
  };

  class SSLCommerzPayment {
    constructor(storeId: string | undefined, storePassword: string | undefined, isLive: boolean);
    init(data: InitData): Promise<InitResponse>;
    validate(data: ValidateData): Promise<ValidateResponse>;
  }

  export default SSLCommerzPayment;
}
