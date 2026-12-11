/**
 * Determine whether the app is currently running in a local/development environment.
 */
export function isDevEnvironment(props) {
    const appEnv = props?.app_env;
    if (typeof appEnv === 'string' && appEnv.length > 0) {
        return ['local', 'development', 'dev'].includes(appEnv.toLowerCase());
    }
    return Boolean(import.meta.env?.DEV);
}
