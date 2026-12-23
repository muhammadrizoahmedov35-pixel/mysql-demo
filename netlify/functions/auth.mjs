import handler from '../../api/auth.js';
import {adapt} from '../../lib/netlify-adapter.js';
export default adapt(handler);
export const config = {path: ["/api/auth", "/auth"]};
