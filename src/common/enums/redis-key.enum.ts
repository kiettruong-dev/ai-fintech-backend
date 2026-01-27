export enum RedisKey {
  AUTH_SESSIONS_USER = 'auth:sessions:user',
  AUTH_SESSION = 'auth:session',
  OTP_CODE = 'otp:code',
  OTP_LAST_REQUEST = 'otp:last_request',
  OTP_REFERENCE = 'otp:reference',

  ESIM = 'esim',
}

export enum RedisTtl {
  FIVE_MIN = 5 * 60 * 1000, // 5 minutes
  ONE_MIN = 60 * 1000, // 1 minute
  TEN_MIN = 10 * 60 * 1000, // 10 minutes
  FOUR_HOUR = 14400000,
  ONE_DAY = 86400000,
  TWO_DAY = 172800000,
}
export enum SERVICE_OTP {
  LOGIN = 'LOGIN',
  REGISTER = 'REGISTER',
  CHANGE_PASSWORD = 'CHANGE_PASSWORD',
  RESET_PASSWORD = 'RESET_PASSWORD',
  ONUS_CREDENTIALS = 'ONUS_CREDENTIALS',
}
