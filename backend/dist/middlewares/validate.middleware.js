import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ERROR_CODES, MESSAGES } from "../constants/messages.js";
import { AppError } from "../utils/AppError.js";
const SOURCES = ["params", "query", "body"];
export function validate(schemas) {
    return (req, _res, next) => {
        const details = [];
        req.validated ??= {};
        for (const source of SOURCES) {
            const schema = schemas[source];
            if (!schema)
                continue;
            const parsed = schema.safeParse(source === "body" ? req.body ?? {} : req[source]);
            if (!parsed.success) {
                for (const issue of parsed.error.issues) {
                    const path = issue.path.join(".");
                    details.push({
                        field: path ? `${source}.${path}` : source,
                        message: issue.message,
                    });
                }
                continue;
            }
            req.validated[source] = parsed.data;
            if (source === "body") {
                req.body = parsed.data;
            }
        }
        if (details.length > 0) {
            return next(new AppError(MESSAGES.VALIDATION_FAILED, HTTP_STATUS.BAD_REQUEST, ERROR_CODES.VALIDATION_ERROR, details));
        }
        next();
    };
}
//# sourceMappingURL=validate.middleware.js.map