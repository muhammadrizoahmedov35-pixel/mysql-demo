import handler from '../../api/admin.js';
import {adapt} from '../../lib/netlify-adapter.js';
export default adapt(handler);
export const config = {path: ["/api/admin", "/admin-api"]};
