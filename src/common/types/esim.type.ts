export type AssignmentResponse = {
  iccid: string;
  matchingId: string;
  rspUrl: string;
  bundle: string;
  reference: string;
  appleInstallUrl: string;
};

export type OrderRequest = {
  type: 'bundle';
  quantity: number;
  item: string;
  iccids: string[];
  allowReassign: boolean;
};

export type OrderBodyRequest = {
  type: 'validate' | 'transaction';
  assign: boolean;
  order: OrderRequest[];
};

export type OrderResponseWithTransaction = {
  type: 'bundle';
  quantity: number;
  item: string;
  iccids: string[];
  allowReassign: boolean;
  esims: [
    {
      iccid: string;
      matchingId: string;
      smdpAddress: string;
    },
  ];
  subTotal: number;
  pricePerUnit: number;
  AllowReassign: boolean;
};

export type OrderBodyResponseWithValidate = {
  order: {
    type: string;
    item: string;
    quantity: number;
    subTotal: number;
    createdDate: Date;
    pricePerUnit: number;
    AllowReassign: boolean;
  }[];
  total: number;
  valid: boolean;
  currency: string;
  createdDate: Date;
  assigned: boolean;
};

export type OrderBodyResponseWithTransaction = {
  total: number;
  assign: boolean;
  orders: OrderResponseWithTransaction[];
  currency: string;
  status: string;
  statusMessage: string;
  orderReference: string;
  createdDate: Date;
  assigned: boolean;
  sourceIP: string;
  runningBalance: string;
};

export type OrderInfo = {
  bundle: string;
  quantity: number;
  iccids?: string[];
};
