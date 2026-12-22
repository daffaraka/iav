export function formatRawCell(value, maxLength = 64) {
    if (value === null || value === undefined) {
        return { isNull: true, display: 'NULL', full: 'NULL', truncated: false };
    }

    const stringVal = typeof value === 'object' ? JSON.stringify(value) : String(value);
    if (stringVal.length > maxLength) {
        return {
            isNull: false,
            display: `${stringVal.slice(0, maxLength)}...`,
            full: stringVal,
            truncated: true,
        };
    }

    return {
        isNull: false,
        display: stringVal,
        full: stringVal,
        truncated: false,
    };
}

export function formatNumberId(num) {
    return new Intl.NumberFormat('id-ID').format(Number(num || 0));
}
