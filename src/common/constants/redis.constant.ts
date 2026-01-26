export enum RedisKey {
   URBOX_BRANDS = 'urbox:brands',
   URBOX_BRAND_ID = 'urbox:brands:id',
   URBOX_CATEGORIES = 'urbox:categories',
   URBOX_BRANDS_IN_CITY = 'urbox:cities',
   URBOX_CITY_OF_BRAND = 'urbox:city:by:brand:id',

   DNPAY_TOKENS = 'dnpay:tokens',
   DNPAY_TOKEN_PAIRS = 'dnpay:tokenPairs',

   AUTH_SESSIONS_USER = 'auth:sessions:user',
   AUTH_SESSION = 'auth:session',
   OTP_CODE = 'otp:code',
   OTP_LAST_REQUEST = 'otp:last_request',
   OTP_REFERENCE = 'otp:reference',

   BANKS_SUPPORTED = 'banks:supported',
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
