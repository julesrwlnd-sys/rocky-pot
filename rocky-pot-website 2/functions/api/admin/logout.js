import { json, sessionCookie } from "../../_lib/rp.js";
export const onRequestPost = () => json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
