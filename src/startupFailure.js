export function startupFailureReason(startupStage, error) {
    if (startupStage === 'port_configuration') return 'invalid_port';
    if (startupStage === 'token_configuration') return 'invalid_token_key';
    if (startupStage === 'database_configuration') return 'missing_connection_string';

    const databaseErrors = [
        error,
        ...Array.from(error?.reason?.servers?.values() ?? [], server => server.error)
    ].filter(Boolean);
    const codes = databaseErrors.flatMap(failure => [failure.code, failure.cause?.code]);
    if (databaseErrors.some(failure => failure.name === 'MongoParseError'
        || (failure.name === 'MongoAPIError' && /^URI must include/i.test(failure.message)))) {
        return 'invalid_connection_string';
    }
    if (codes.includes(18) || databaseErrors.some(failure => /authentication failed|bad auth/i.test(failure.message))) {
        return 'database_authentication_failed';
    }
    if (codes.includes(13)) return 'database_permission_denied';
    if (codes.includes(11000)) return 'duplicate_database_records';
    if (codes.some(code => ['ENOTFOUND', 'ENODATA', 'EAI_AGAIN'].includes(code))) return 'database_dns_failed';
    if (databaseErrors.some(failure => failure.name === 'MongoServerSelectionError')
        || codes.some(code => ['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'EHOSTUNREACH'].includes(code))) {
        return 'database_unreachable';
    }
    return 'database_error';
}
