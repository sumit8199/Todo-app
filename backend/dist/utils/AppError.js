import { HTTP_STATUS } from "../constants/httpStatus.js";
export class AppError extends Error {
    statusCode;
    code;
    details;
    constructor(message, statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, code = "INTERNAL_ERROR", details) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
        this.name = "AppError";
    }
}
//# sourceMappingURL=AppError.js.map