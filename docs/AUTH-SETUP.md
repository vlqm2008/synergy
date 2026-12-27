# Hướng dẫn cấu hình xác thực cho Synergy (Supabase Auth · Google · Microsoft · Cloudflare Turnstile)

> **Lưu ý:** Trang đăng nhập và các file `login.html`, `js/auth-config.js`, `js/auth-flow.js`, `css/auth-flow.css` đã được gỡ khỏi Synergy. Tài liệu này chỉ còn giá trị nếu khôi phục các file đó từ lịch sử Git (commit `11d007a`).

Tài liệu này hướng dẫn cấu hình xác thực cho trang tĩnh **Synergy** chạy trên **GitHub Pages** (`https://vlqm2008.github.io/synergy/`).

> **Nguyên tắc bảo mật bắt buộc**
> - Chỉ điền **khóa công khai** (`supabaseUrl`, `supabaseAnonKey` / `sb_publishable_*`, `turnstileSiteKey`) vào `js/auth-config.js`.
> - **Tuyệt đối không** đưa `service_role`, `sb_secret_*`, Google/Microsoft `Client Secret`, hoặc Cloudflare Turnstile `Secret Key` vào mã nguồn frontend hay commit lên GitHub.
> - Tính năng nào chưa cấu hình xong thì giữ `false` hoặc chuỗi rỗng `""` trong `js/auth-config.js` để giao diện tự ẩn nút (không hiển thị nút giả).

---

## 1. Cấu hình Supabase Project & Row Level Security (RLS)

1. Đăng nhập [Supabase Dashboard](https://supabase.com/dashboard) và tạo project mới.
2. Vào **SQL Editor** → tạo query mới → dán toàn bộ nội dung file [`supabase/schema_rls.sql`](../supabase/schema_rls.sql) → bấm **Run**:
   - Tạo bảng `public.user_profiles` và `public.saved_scenarios`.
   - Bật `ENABLE ROW LEVEL SECURITY` và `FORCE ROW LEVEL SECURITY`, khóa quyền `anon`, chỉ cho phép người dùng đã đăng nhập thao tác trên dòng có `auth.uid()` của chính họ.
3. Vào **Authentication → URL Configuration**:
   - **Site URL**: `https://vlqm2008.github.io/synergy`
   - **Redirect URLs** (thêm các dòng sau):
     - `https://vlqm2008.github.io/synergy/login.html`
     - `https://vlqm2008.github.io/synergy/login.html*`
     - `https://vlqm2008.github.io/synergy/workspace.html*`
     - *(Nếu test local)* `http://127.0.0.1:8765/login.html*` và `http://localhost:8765/login.html*`
4. Vào **Authentication → Sign In / Providers → Email**:
   - Bật **Enable Email provider** và **Confirm email** (bắt buộc xác nhận email khi đăng ký).
   - Đặt độ dài mật khẩu tối thiểu (**Minimum password length**) ≥ `8`.
   - Giữ chế độ chống dò email mặc định của Supabase (không tiết lộ tài khoản đã tồn tại qua API đăng ký/khôi phục).
5. Vào **Project Settings → API**:
   - Sao chép **Project URL** và **anon / publishable public key** (KHÔNG copy `service_role`!).
   - Dán vào [`js/auth-config.js`](../js/auth-config.js):
     ```js
     supabaseUrl: "https://<project-ref>.supabase.co",
     supabaseAnonKey: "<anon-or-publishable-key>",
     ```

---

## 2. Cấu hình Cloudflare Turnstile (Chống bot & kiểm tra token tại Supabase)

1. Mở [Cloudflare Dashboard → Turnstile](https://dash.cloudflare.com/?to=/:account/turnstile) → **Add Widget**:
   - **Domains**: thêm `vlqm2008.github.io` (và `localhost` / `127.0.0.1` nếu muốn test cục bộ).
   - **Widget Mode**: chọn `Managed`.
2. Sau khi tạo, Cloudflare cấp 2 khóa:
   - **Site Key (công khai)**: dán vào `turnstileSiteKey` trong [`js/auth-config.js`](../js/auth-config.js).
   - **Secret Key (bí mật)**: **CHỈ** dán vào **Supabase Dashboard → Authentication → Attack Protection → Enable Captcha protection → Choose Cloudflare Turnstile → Captcha secret** → bấm **Save**.
3. Khi `turnstileSiteKey` có giá trị, `login.html` sẽ tự hiển thị widget Turnstile và gửi `captchaToken` kèm mọi yêu cầu đăng ký, đăng nhập và quên mật khẩu để Supabase kiểm tra trực tiếp với Cloudflare.

---

## 3. Cấu hình Đăng nhập bằng Google

1. Mở [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials):
   - Cấu hình **OAuth consent screen** (External, điền tên ứng dụng `Synergy`, email hỗ trợ, domain `supabase.co` và `vlqm2008.github.io`).
   - Chọn **Create Credentials → OAuth client ID → Web application**.
   - **Authorized JavaScript origins**: `https://vlqm2008.github.io`
   - **Authorized redirect URIs**: dán đúng **Callback URL** lấy từ Supabase (`https://<project-ref>.supabase.co/auth/v1/callback`).
2. Sao chép **Client ID** và **Client Secret** sang **Supabase Dashboard → Authentication → Providers → Google** → bật **Enable Sign in with Google** → **Save**.
3. Sau khi lưu xong trên Supabase, mở [`js/auth-config.js`](../js/auth-config.js) và đổi:
   ```js
   enableGoogleOAuth: true,
   ```

---

## 4. Cấu hình Đăng nhập bằng Microsoft (Azure / Entra ID)

1. Mở [Microsoft Entra Admin Center → App registrations](https://entra.microsoft.com/) → **New registration**:
   - **Name**: `Synergy Campus Energy`
   - **Supported account types**: *Accounts in any organizational directory and personal Microsoft accounts* (để hỗ trợ cả email trường đại học Microsoft 365 và tài khoản cá nhân).
   - **Redirect URI**: chọn nền tảng **Web** và dán Callback URL của Supabase (`https://<project-ref>.supabase.co/auth/v1/callback`).
2. Sau khi tạo App:
   - Ghi lại **Application (client) ID** và URL Tenant (`https://login.microsoftonline.com/common` hoặc tenant cụ thể).
   - Vào **Certificates & secrets → New client secret** → tạo secret và sao chép giá trị **Value** ngay lập tức.
3. Mở **Supabase Dashboard → Authentication → Providers → Azure**:
   - Bật **Azure Enabled**.
   - Điền **Application (client) ID**, **Secret Value** (vừa tạo) và **Azure Tenant URL** → **Save**.
4. Sau khi lưu xong trên Supabase, mở [`js/auth-config.js`](../js/auth-config.js) và đổi:
   ```js
   enableMicrosoftOAuth: true,
   ```
