// F-01: the tests never read apps/api/.env. Values come from the shell or from apps/api/.env.test (ignored by git),
// which holds only test credentials: TEST_ADMIN_DATABASE_URL, DATABASE_URL, API_DATABASE_URL.
// VI: test không bao giờ đọc .env; giá trị lấy từ shell hoặc từ .env.test (chỉ chứa thông tin của database thử).
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

export const TEST_ENV_FILE = fileURLToPath(new URL('../../.env.test', import.meta.url));

// Values already set in the shell win over the file.
if (existsSync(TEST_ENV_FILE)) dotenv.config({ path: TEST_ENV_FILE, override: false });
