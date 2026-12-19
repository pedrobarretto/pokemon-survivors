/**
 * A list as a Postgres array literal (`{"a","b"}`), for `any(${textArray(ids)}::text[])`.
 * postgres.js sends a JS array as an array only when its connection knows the
 * array types, which it fetches as it opens (`fetch_types`); a connection
 * whose fetch failed sends it as plain text (`['u_a']` as `u_a`) and Postgres
 * answers "malformed array literal". A literal is plain text either way, so it
 * reads the same whether the types were fetched or not. Every element is
 * quoted, so commas, braces, quotes, backslashes and the word NULL stay text.
 */
export const textArray = (xs: readonly string[]): string => `{${xs.map((x) => `"${x.replace(/[\\"]/g, (c) => `\\${c}`)}"`).join(',')}}`
