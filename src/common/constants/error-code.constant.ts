export const APP_ERRORS = {
  SYSTEM: {
    SYS_UNKNOWN: {
      code: 1000,
      description: 'Unknown system error',
    },
    SYS_MAINTENANCE: {
      code: 1001,
      description: 'System is under scheduled maintenance',
    },
    SYS_RATE_LIMIT: {
      code: 1002,
      description: 'Client is rate limited due to calling API too quickly',
    },
    SYS_DB_CONNECTION: {
      code: 1003,
      description: 'Cannot connect to the database',
    },
    SYS_DB_QUERY_FAIL: {
      code: 1004,
      description: 'Database query error (Syntax or Timeout)',
    },
    SYS_EXTERNAL_TIMEOUT: {
      code: 1005,
      description: 'Timeout waiting for response from third-party service',
    },
    SYS_VERSION_DEPRECATED: {
      code: 1006,
      description: 'This API version is deprecated, please upgrade the app',
    },
  },
  AUTH: {
    AUTH_INVALID_TOKEN: {
      code: 1100,
      description: 'Token is invalid or has been revoked',
    },
    AUTH_EXPIRED_TOKEN: {
      code: 1101,
      description: 'Token has expired (Refresh Token required)',
    },
    AUTH_WRONG_CREDENTIALS: {
      code: 1102,
      description: 'Incorrect email or password',
    },
    AUTH_MISSING_PERMISSION: {
      code: 1103,
      description: 'No access permission (Insufficient role)',
    },
    AUTH_ACCOUNT_LOCKED: {
      code: 1104,
      description: 'Account locked due to violation or security reasons',
    },
    AUTH_EMAIL_UNVERIFIED: {
      code: 1105,
      description: 'Email not verified via OTP/Link',
    },
    AUTH_OTP_INVALID: {
      code: 1106,
      description: 'OTP code is invalid',
    },
    AUTH_OTP_EXPIRED: {
      code: 1107,
      description: 'OTP code has expired',
    },
    AUTH_RECOVERY_FAIL: {
      code: 1108,
      description: 'Password recovery request is invalid or has expired',
    },
    AUTH_INVALID_GOOGLE_TOKEN: {
      code: 1109,
      description: 'Invalid Google token',
    },
  },
  ESIM: {
    ESIM_NOT_FOUND: {
      code: 1200,
      description: 'Data plan does not exist in the system',
    },
    ESIM_OUT_OF_STOCK: {
      code: 1201,
      description: 'No QR code (Profile) left in stock',
    },
    ESIM_INCOMPATIBLE: {
      code: 1202,
      description: 'Device not supported (Based on IMEI/Model)',
    },
    ESIM_REGION_RESTRICT: {
      code: 1203,
      description: 'Data plan not available in this country',
    },
    ESIM_VENDOR_OFFLINE: {
      code: 1204,
      description: 'eSIM provider (Airalo, etc.) is under maintenance',
    },
    ESIM_INVALID_DATA_PLAN: {
      code: 1205,
      description: 'Invalid data plan configuration (Capacity, usage days)',
    },
    ESIM_DUPLICATE_ORDER: {
      code: 1206,
      description: 'Duplicate request for the same device',
    },
    ESIM_ACTIVATION_FAIL: {
      code: 1207,
      description: 'Technical error when activating profile from vendor',
    },
    ESIM_PROFILE_EXPIRED: {
      code: 1208,
      description: 'Activation code expired but not used',
    },
  },
  PAYMENT: {
    PAY_INIT_FAIL: {
      code: 1300,
      description: 'Failed to initialize transaction with PayPal',
    },
    PAY_CANCELLED: {
      code: 1301,
      description: 'User cancelled on PayPal page',
    },
    PAY_INSUFFICIENT: {
      code: 1302,
      description: 'PayPal account has insufficient funds',
    },
    PAY_DECLINED: {
      code: 1303,
      description: 'Credit card/Bank declined the transaction',
    },
    PAY_CAPTURE_FAIL: {
      code: 1304,
      description: 'Unable to complete capture after authorization',
    },
    PAY_CURRENCY_INVALID: {
      code: 1305,
      description: 'Currency does not match system configuration',
    },
    PAY_ORDER_EXPIRED: {
      code: 1306,
      description: 'Order expired (Checkout timeout)',
    },
    PAY_REFUND_FAIL: {
      code: 1307,
      description: 'Error occurred during automatic refund',
    },
    PAY_DISPUTE_OPENED: {
      code: 1308,
      description: 'Order is under dispute on PayPal',
    },
    PAY_FRAUD_DETECTED: {
      code: 1309,
      description: 'PayPal flagged transaction as potentially fraudulent',
    },
    PAY_CONFIG_NOT_FOUND: {
      code: 1310,
      description: 'Payment configuration not found',
    },
    PAY_CONFIG_INVALID: {
      code: 1311,
      description: 'Payment configuration is invalid',
    },
    PAY_CONFIG_INACTIVE: {
      code: 1312,
      description: 'Payment configuration is inactive',
    },
    PAY_CALLBACK_URL_INVALID: {
      code: 1313,
      description: 'Callback URL is not in the whitelist',
    },
    PAY_METHOD_NOT_SUPPORTED: {
      code: 1314,
      description: 'Payment method is not supported',
    },
    CUSTOMER_NOT_ALLOWED: {
      code: 1315,
      description: 'Customer is not allowed to make purchases',
    },
  },
  USER: {
    USER_NOT_FOUND: {
      code: 1400,
      description: 'User account does not exist',
    },
    USER_ALREADY_EXISTS: {
      code: 1401,
      description: 'User with given email already exists',
    },
    USER_PASSWORD_WEAK: {
      code: 1402,
      description: 'Password does not meet security requirements',
    },
    USER_PROFILE_INCOMPLETE: {
      code: 1403,
      description: 'User profile is incomplete',
    },
    USER_UNAUTHORIZED_ACTION: {
      code: 1404,
      description: 'User not authorized to perform this action',
    },
    USER_STATUS_INVALID: {
      code: 1405,
      description: 'User account status does not allow this operation',
    },
    USER_PASSWORD_NOT_SET: {
      code: 1406,
      description: 'Password not set. Use set password first',
    },
    USER_INCORRECT_PASSWORD: {
      code: 1407,
      description: 'Old password is incorrect',
    },
  },
  VALIDATION: {
    VAL_REQUIRED: {
      code: 1500,
      description: 'Required field is empty',
    },
    VAL_INVALID_EMAIL: {
      code: 1501,
      description: 'Invalid email format',
    },
    VAL_INVALID_IMEI: {
      code: 1502,
      description: 'IMEI number must be exactly 15 digits',
    },
    VAL_TOO_SHORT: {
      code: 1503,
      description: 'Data is shorter than the minimum length',
    },
    VAL_TOO_LONG: {
      code: 1504,
      description: 'Data is longer than the maximum length',
    },
    VAL_INVALID_DATE: {
      code: 1505,
      description: 'Invalid date format',
    },
    VAL_NUMERIC_ONLY: {
      code: 1506,
      description: 'Only numeric values are allowed',
    },
  },
  ORDER: {
    ORDER_NOT_FOUND: {
      code: 1600,
      description: 'Order code not found',
    },
    ORDER_STATUS_INVALID: {
      code: 1601,
      description: 'Order status does not allow this operation',
    },
    ORDER_MAIL_SEND_FAIL: {
      code: 1602,
      description: 'Transaction succeeded but failed to send email with QR',
    },
    ORDER_LIMIT_REACHED: {
      code: 1603,
      description: 'User has exceeded the allowed purchase quantity per day',
    },
    ORDER_ALREADY_PAID: {
      code: 1604,
      description: 'Order is already paid',
    },
    ORDER_PAYMENT_EXPIRED: {
      code: 1605,
      description: 'Order payment has expired',
    },
    ORDER_BUY_ESIM_FAIL: {
      code: 1606,
      description: 'Failed to purchase eSIM for the order',
    },
  },
};

Object.freeze(APP_ERRORS);
