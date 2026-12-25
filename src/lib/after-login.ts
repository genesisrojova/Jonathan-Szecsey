/** Set when a signed-out visitor opens the playbook web page or Jonathan's link to it, so signing in takes them there and not to Home. */
export const AFTER_LOGIN_COOKIE = "ah_after_login";

const ALLOWED = /^\/guide(\/link\/[\w-]{32})?$/;

/** Only the playbook page and links to it, so the cookie can't send anyone elsewhere. */
export const afterLoginPath = (path: string | undefined) => (path && ALLOWED.test(path) ? path : null);
