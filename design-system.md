# Gym Tracker — Design System

**Nguồn:** kế thừa trực tiếp từ VizHIS design system (font Poppins, primary blue #2771e7, gray palette, MUI-style form với label trên).

Không hardcode hex trong component — luôn dùng CSS variables / Tailwind token.

---

## Font

- **Poppins** — Google Fonts, weights 300/400/500/600/700
- Scale text chuẩn:
  - Label: 13px / weight 500 / `--text-label` (#484c4f)
  - Body: 14px / weight 400 / `--text-body` (#2d2f31)
  - Heading: 14-16px / weight 600 / `--text-emphasized` (#1b1c1e)
  - Placeholder/disabled: `--text-placeholder-disabled` (#b5bdc5)

## Color palette (full scale)

### Primary — Blue
| Token | Hex |
|---|---|
| `--primary-900` | `#0d236e` |
| `--primary-800` | `#163485` |
| `--primary-700` | `#234ba6` |
| `--primary-600` | `#3366c6` |
| **`--primary-500` (main)** | **`#2771e7`** |
| `--primary-400` | `#5d92e8` |
| `--primary-300` | `#90cdf7` |
| `--primary-200` | `#b6d9fc` |
| `--primary-100` | `#daedfd` |
| `--primary-50` | `#eff8ff` |
| `--primary-0` | `#f6fbff` |

### Gray (neutral)
| Token | Hex |
|---|---|
| `--gray-900` | `#1b1c1e` |
| `--gray-800` | `#2d2f31` |
| `--gray-700` | `#484c4f` |
| `--gray-600` | `#6d7176` |
| `--gray-500` | `#91979e` |
| `--gray-400` | `#b5bdc5` |
| `--gray-300` | `#cfd4d9` |
| `--gray-200` | `#dee1e5` |
| `--gray-100` | `#edeff1` |
| `--gray-50`  | `#f8f8f9` |

### Functional (status)
| Semantic | bg | text |
|---|---|---|
| Info (blue) | `#f6fbff` | `#2771e7` |
| Success (green) | `#e0fde0` | `#3eac57` |
| Warning (orange) | `#fff8da` | `#ff8a5a` |
| Pending (yellow) | `#fffde9` | `#e4b31e` |
| Danger (red) | `#ffe6e5` | `#ee2d2d` |

**Dùng cho app gym:**
- Success chip → "PR mới", "Hoàn thành buổi tập"
- Info → "Rest day", "Đang tập"
- Warning → "Giảm tạ so với lần trước"
- Pending → "Chưa log", "Nháp plan"
- Danger → "Bỏ lỡ buổi tập"

## Setup trong Next.js + Tailwind + shadcn

### 1. Install Poppins
Trong `app/layout.tsx`:
```tsx
import { Poppins } from 'next/font/google';
const poppins = Poppins({
  subsets: ['latin', 'vietnamese'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-poppins',
});
export default function RootLayout({ children }) {
  return (
    <html lang="vi" className={poppins.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
```

### 2. `app/globals.css` — CSS variables
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    /* Primary blue */
    --primary-900: #0d236e; --primary-800: #163485; --primary-700: #234ba6;
    --primary-600: #3366c6; --primary-500: #2771e7; --primary-400: #5d92e8;
    --primary-300: #90cdf7; --primary-200: #b6d9fc; --primary-100: #daedfd;
    --primary-50:  #eff8ff; --primary-0:   #f6fbff;

    /* Gray */
    --gray-900: #1b1c1e; --gray-800: #2d2f31; --gray-700: #484c4f;
    --gray-600: #6d7176; --gray-500: #91979e; --gray-400: #b5bdc5;
    --gray-300: #cfd4d9; --gray-200: #dee1e5; --gray-100: #edeff1;
    --gray-50:  #f8f8f9;

    /* Functional */
    --red-500: #ee2d2d; --red-0: #ffe6e5;
    --green-500: #3eac57; --green-0: #e0fde0;
    --orange-500: #ff8a5a; --orange-0: #fff8da;
    --yellow-500: #e4b31e; --yellow-0: #fffde9;

    /* Semantic */
    --bg-page: #fafafa;
    --bg-card: #ffffff;
    --bg-table-header: var(--gray-50);
    --bg-input-disabled: var(--gray-100);
    --border-line: var(--gray-100);
    --border-field: var(--gray-200);
    --border-active: var(--primary-400);
    --text-body: var(--gray-800);
    --text-label: var(--gray-700);
    --text-emphasized: var(--gray-900);
    --text-placeholder: var(--gray-400);

    /* shadcn/ui HSL equivalents — map tới VizHIS palette */
    --background: 0 0% 98%;              /* #fafafa */
    --foreground: 220 4% 11%;            /* #1b1c1e */
    --card: 0 0% 100%;
    --card-foreground: 220 4% 11%;
    --primary: 215 81% 53%;              /* #2771e7 */
    --primary-foreground: 0 0% 100%;
    --secondary: 210 14% 96%;            /* gray-50 */
    --secondary-foreground: 220 4% 11%;
    --muted: 210 14% 96%;
    --muted-foreground: 213 4% 35%;      /* gray-700 */
    --accent: 210 100% 98%;              /* primary-50 */
    --accent-foreground: 215 81% 53%;
    --destructive: 0 85% 56%;            /* #ee2d2d */
    --destructive-foreground: 0 0% 100%;
    --border: 210 10% 93%;               /* gray-100 */
    --input: 210 10% 89%;                /* gray-200 */
    --ring: 215 72% 64%;                 /* primary-400 */
    --radius: 0.5rem;
  }
}

body {
  background: var(--bg-page);
  color: var(--text-body);
  font-family: var(--font-poppins), system-ui, sans-serif;
}
```

### 3. `tailwind.config.ts`
```ts
import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-poppins)', 'system-ui', 'sans-serif'],
      },
      colors: {
        // VizHIS full palette
        primary: {
          0: '#f6fbff', 50: '#eff8ff', 100: '#daedfd', 200: '#b6d9fc',
          300: '#90cdf7', 400: '#5d92e8', 500: '#2771e7', 600: '#3366c6',
          700: '#234ba6', 800: '#163485', 900: '#0d236e',
          DEFAULT: '#2771e7',
        },
        gray: {
          50: '#f8f8f9', 100: '#edeff1', 200: '#dee1e5', 300: '#cfd4d9',
          400: '#b5bdc5', 500: '#91979e', 600: '#6d7176', 700: '#484c4f',
          800: '#2d2f31', 900: '#1b1c1e',
        },
        success: { DEFAULT: '#3eac57', bg: '#e0fde0' },
        warning: { DEFAULT: '#ff8a5a', bg: '#fff8da' },
        pending: { DEFAULT: '#e4b31e', bg: '#fffde9' },
        danger:  { DEFAULT: '#ee2d2d', bg: '#ffe6e5' },

        // shadcn vars (giữ nguyên cho shadcn/ui components)
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: { DEFAULT: 'hsl(var(--card))', foreground: 'hsl(var(--card-foreground))' },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        destructive: { DEFAULT: 'hsl(var(--destructive))', foreground: 'hsl(var(--destructive-foreground))' },
        muted: { DEFAULT: 'hsl(var(--muted))', foreground: 'hsl(var(--muted-foreground))' },
        accent: { DEFAULT: 'hsl(var(--accent))', foreground: 'hsl(var(--accent-foreground))' },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
} satisfies Config;
```

## Component rules (nhớ khi build)

### Card / Panel
- `bg-white border border-gray-100 rounded-lg p-4`
- Shadow nhẹ hoặc không — không gradient

### Form fields
- **Label luôn phía trên field**, không floating:
  ```tsx
  <label className="block text-[13px] font-medium text-gray-700 mb-1.5">
    Số kg
  </label>
  <input className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm text-gray-800
                    focus:border-primary-400 focus:outline-none"
         inputMode="decimal" />
  ```

### Button primary
- `bg-primary hover:bg-primary-400 active:bg-primary-600 text-white px-4 py-2 rounded-md text-sm font-medium`
- Disabled: `bg-primary-200`

### Button secondary (outlined)
- `border border-primary text-primary px-4 py-2 rounded-md`

### Status chip
- `inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium`
- Variants:
  - Success: `bg-success-bg text-success`
  - Danger: `bg-danger-bg text-danger`
  - Warning: `bg-warning-bg text-warning`
  - Pending: `bg-pending-bg text-pending`

### Tab
- Active: `text-primary border-b-2 border-primary font-semibold`
- Inactive: `text-gray-700 border-b-2 border-transparent`

## Anti-patterns — tránh

- ❌ Hardcode `#2771e7` trong code — dùng `primary` hoặc `var(--primary-500)`
- ❌ Font Inter / Roboto / Arial — chỉ Poppins
- ❌ Floating label kiểu MUI — label luôn trên field
- ❌ `rounded-xl` hoặc `rounded-2xl` cho form/card — tối đa `rounded-lg`
- ❌ Gradient background trên card
- ❌ Dùng placeholder thay label

## Apply trong app gym

Cụ thể các màn:

| Màn | Dùng pattern |
|---|---|
| Home — lịch tập hôm nay | Card header + grid exercise cards |
| Library | Filter bar + grid cards |
| Exercise detail | Header card (ảnh carousel) + tabbed sections |
| Session logger | Card mỗi exercise với grid set rows + primary button "Done" |
| Rest timer modal | Modal overlay max-w-[400px] + text-emphasized MM:SS to lớn |
| Onboarding wizard | Full-screen card center + progress dots + primary button "Tiếp" |
| Progress dashboard | Grid KPI cards + charts |

## Khác biệt mobile-first so với VizHIS

VizHIS mặc định cho desktop (tables + sidebar). Gym app mobile-first:
- Bỏ sidebar, dùng **bottom nav** 4 tab: Home / Library / History / Me
- Table → stacked cards
- Modal full-screen trên mobile, không overlay nhỏ
- Tap target ≥ 44px
- `rounded-xl` cho bottom sheet (ngoại lệ) để mềm mại hơn
