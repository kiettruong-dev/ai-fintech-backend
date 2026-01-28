export type CreatePayPalRefundRequest = {
  capture_id: string;
  note_to_payer: string;
  invoice_id: string;
  amount: {
    currency_code: string;
    value: string;
  };
};
