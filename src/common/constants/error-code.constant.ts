import { MAX } from 'class-validator';

export const EMAIL_ERROR_CODE = 1000;
export const PASSWORD_ERROR_CODE = 2000;
export const LOGIN_ERROR_CODE = 3000;
export const TOKEN_ERROR_CODE = 4000;
export const OTP_ERROR_CODE = 5000;
export const LOGOUT_ERROR_CODE = 6000;
export const WALLET_ERROR_CODE = 7000;
export const TRAN_ERROR_CODE = 8000;
export const USER_ERROR_CODE = 9000;
export const PAYMENT_ERROR_CODE = 10000;
export const PHONE_ERROR_CODE = 11000;
export const ORDER_ERROR_CODE = 12000;
export const DNPAY_ERROR_CODE = 13000;

export const APP_ERRORS = {
  // 10xx: AUTHENTICATION (Xác thực)
  AUTH: {
    UNAUTHORIZED: 1000, // Chưa đăng nhập
    TOKEN_EXPIRED: 1001, // Token hết hạn
    TOKEN_INVALID: 1002, // Token không hợp lệ
    REFRESH_TOKEN_FAILED: 1003, // Refresh token không thành công
    SESSION_TERMINATED: 1004, // Phiên làm việc bị ngắt (đăng nhập nơi khác)
    PERMISSION_DENIED: 1005, // Không có quyền truy cập (403 Forbidden)
  },

  // 11xx: ACCOUNT & USER (Tài khoản)
  USER: {
    NOT_FOUND: 1100, // Không tìm thấy người dùng
    ALREADY_EXISTS: 1101, // Người dùng đã tồn tại
    ACCOUNT_LOCKED: 1102, // Tài khoản bị khóa
    ACCOUNT_NOT_VERIFIED: 1103, // Tài khoản chưa xác thực (Email/Phone)
    INVALID_CREDENTIALS: 1104, // Sai email hoặc mật khẩu
    WEAK_PASSWORD: 1105, // Mật khẩu quá yếu
  },

  // 12xx: VALIDATION & INPUT (Dữ liệu đầu vào)
  VALIDATION: {
    BAD_REQUEST: 1200, // Dữ liệu gửi lên không đúng cấu trúc
    MISSING_FIELD: 1201, // Thiếu trường thông tin bắt buộc
    INVALID_FORMAT: 1202, // Sai định dạng (Regex fail)
    FILE_TOO_LARGE: 1203, // File quá dung lượng
    UNSUPPORTED_MEDIA: 1204, // Định dạng file không hỗ trợ
    CONFLICT: 1205, // Truong hop trung lap dữ liệu (Conflict)
    NOT_FOUND: 1206, // Không tìm thấy dữ liệu
    MAX_LIMIT_REACHED: 1207, // Đạt giới hạn tối đa cho phép
  },

  // 13xx: OTP & VERIFICATION (Xác thực danh tính)
  VERIFY: {
    OTP_EXPIRED: 1300, // Mã OTP hết hạn
    OTP_INCORRECT: 1301, // Sai mã OTP
    TOO_MANY_REQUESTS: 1302, // Gửi yêu cầu quá nhanh/nhiều
    LIMIT_REACHED: 1303, // Vượt quá số lần thử cho phép
  },

  // 20xx: TRANSACTION & WALLET (Giao dịch & Ví)
  FINANCE: {
    INSUFFICIENT_BALANCE: 2000, // Không đủ số dư
    WALLET_LOCKED: 2001, // Ví bị phong tỏa
    TRANSACTION_FAILED: 2002, // Giao dịch thất bại
    DUPLICATE_TRANSACTION: 2003, // Giao dịch trùng lặp (Idempotency)
    INVALID_CURRENCY: 2004, // Đơn vị tiền tệ không hợp lệ
    LIMIT_EXCEEDED: 2005, // Vượt hạn mức giao dịch trong ngày
  },

  // 30xx: ORDER & PAYMENT (Đơn hàng & Thanh toán)
  PAYMENT: {
    ORDER_NOT_FOUND: 3000, // Không tìm thấy đơn hàng
    ORDER_EXPIRED: 3001, // Đơn hàng đã quá hạn thanh toán
    PAYMENT_REJECTED: 3002, // Thẻ/Cổng thanh toán từ chối
    GATEWAY_TIMEOUT: 3003, // Cổng thanh toán phản hồi chậm
    PROVIDER_MAINTENANCE: 3004, // Đối tác thanh toán đang bảo trì
  },

  // 9xxx: SYSTEM ERRORS (Lỗi hệ thống)
  SYSTEM: {
    INTERNAL_ERROR: 9000, // Lỗi Server (500)
    SERVICE_UNAVAILABLE: 9001, // Dịch vụ tạm thời không khả dụng
    DATABASE_ERROR: 9002, // Lỗi truy vấn cơ sở dữ liệu
    THIRD_PARTY_ERROR: 9003, // Lỗi từ bên thứ 3 (API ngoài)
    MAINTENANCE_MODE: 9999, // Hệ thống đang bảo trì toàn bộ
  },
};

Object.freeze(APP_ERRORS);
