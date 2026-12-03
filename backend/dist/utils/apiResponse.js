import { HTTP_STATUS } from "../constants/httpStatus.js";
export function sendSuccess(res, data, statusCode = HTTP_STATUS.OK, meta) {
    const payload = meta
        ? { success: true, data, meta }
        : { success: true, data };
    res.status(statusCode).json(payload);
}
export function sendCreated(res, data) {
    sendSuccess(res, data, HTTP_STATUS.CREATED);
}
export function sendNoContent(res) {
    res.status(HTTP_STATUS.NO_CONTENT).send();
}
//# sourceMappingURL=apiResponse.js.map